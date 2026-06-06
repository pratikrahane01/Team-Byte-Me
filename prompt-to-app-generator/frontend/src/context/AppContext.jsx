import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import { api } from '../services/api';

const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  const [currentApp, setCurrentApp] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStatus, setGenerationStatus] = useState('');
  const [generationMeta, setGenerationMeta] = useState(null);
  const [projects, setProjects] = useState([]);
  const [templates, setTemplates] = useState([]);

    const generateNewApp = async (prompt, options = {}) => {
    const { isIterative = false, template = null } = options;
    setIsGenerating(true);
    setGenerationStatus('Generating with AI...');
    if (!isIterative) {
      setCurrentApp(null);
    }
    try {
      const payload = { 
        prompt, 
        existingApp: isIterative ? currentApp : null,
        template,
      };
      const data = await api.generateApp(payload);
      setGenerationMeta(data.generationMeta || null);
      
      if (data.generationMeta?.usedFallback) {
        setGenerationStatus('Fallback preview generated because AI response was invalid. Try regenerating for a full AI result.');
      } else if (data.wasAutoFixed) {
        setGenerationStatus('AI output had issues. Auto-fixed code.');
      } else {
        setGenerationStatus('App generated successfully!');
      }
      
      setCurrentApp(data);
      
      // Auto-save project
      try {
        const result = await api.saveProject(data);
        if (result && result.projectId) {
          data.id = result.projectId;
          setCurrentApp(data);
        }
        await loadProjects();
      } catch (err) {
        console.error("Auto-save failed", err);
        toast.error("App generated, but failed to auto-save project.");
      }
    } catch (error) {
      console.error("Failed to generate app", error);
      const errorMsg = error.response?.data?.detail || error.message || 'An error occurred during generation.';
      setGenerationStatus(errorMsg);
    } finally {
      setIsGenerating(false);
    }
  };

  useEffect(() => {
    loadProjects();
    loadTemplates();
  }, []);

  const loadProjects = useCallback(async () => {
    try {
      const data = await api.getProjects();
      setProjects(data);
    } catch (error) {
      console.error("Failed to load projects", error);
    }
  }, []);

  const loadTemplates = useCallback(async () => {
    try {
      const data = await api.getTemplates();
      setTemplates(data);
    } catch (error) {
      console.error("Failed to load templates", error);
    }
  }, []);

  const deleteProject = async (id) => {
    try {
      await api.deleteProject(id);
      await loadProjects();
    } catch (error) {
      console.error("Failed to delete project", error);
      throw error;
    }
  };

  const loadProjectById = async (projectId) => {
    try {
      const result = await api.getProjectById(projectId);
      if (result && result.data) {
        let appDataPayload = result.data;
        if (typeof appDataPayload === 'string') {
          try {
            appDataPayload = JSON.parse(appDataPayload);
          } catch (e) {
            console.error("Failed to parse project data string", e);
          }
        }
        
        // Ensure ID is attached to the app data
        const appData = { ...appDataPayload, id: result.id };
        setCurrentApp(appData);
        return appData;
      }
      return null;
    } catch (error) {
      console.error("Failed to load project", error);
      throw error;
    }
  };

  const updateAppThumbnail = async (thumbnailBase64) => {
    if (!currentApp || !currentApp.id) return;
    try {
      await api.updateProject(currentApp.id, { thumbnail: thumbnailBase64 });
      await loadProjects();
    } catch (error) {
      console.error("Failed to save thumbnail", error);
    }
  };

  const updateComponent = (componentName, newCode) => {
    if (currentApp) {
      setCurrentApp({
        ...currentApp,
        components: {
          ...currentApp.components,
          [componentName]: newCode
        }
      });
    }
  };

  return (
    <AppContext.Provider value={{ 
      currentApp, 
      isGenerating,
      generationStatus,
      generationMeta,
      projects, 
      templates,
      generateNewApp, 
      loadProjects,
      loadProjectById,
      deleteProject,
      updateComponent,
      updateAppThumbnail,
      setCurrentApp,
      setGenerationStatus
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => useContext(AppContext);
