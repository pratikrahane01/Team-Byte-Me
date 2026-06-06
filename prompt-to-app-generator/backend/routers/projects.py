from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from typing import Dict, Any, List
import uuid
import json
from database import get_db
from routers.auth import get_current_user

router = APIRouter(prefix="/api/projects", tags=["Projects"])


@router.get("/dashboard")
async def get_dashboard(current_user: dict = Depends(get_current_user)):
    conn = get_db()
    cursor = conn.cursor()
    uid = current_user["id"]

    # ── Total projects ──────────────────────────────────────
    cursor.execute("SELECT COUNT(*) as cnt FROM projects WHERE user_id = ?", (uid,))
    total_projects = cursor.fetchone()["cnt"]

    # ── Storage used (sum of data column byte lengths) ──────
    cursor.execute("SELECT SUM(LENGTH(data)) as total FROM projects WHERE user_id = ?", (uid,))
    storage_row = cursor.fetchone()
    storage_bytes = storage_row["total"] or 0
    storage_kb = round(storage_bytes / 1024, 1)

    # ── Account age ──────────────────────────────────────────
    cursor.execute(
        "SELECT CAST(JULIANDAY('now') - JULIANDAY(created_at) AS INTEGER) as age FROM users WHERE id = ?",
        (uid,)
    )
    age_row = cursor.fetchone()
    account_age_days = age_row["age"] if age_row else 0

    # ── Last generation time ─────────────────────────────────
    cursor.execute(
        "SELECT MAX(created_at) as last_gen FROM projects WHERE user_id = ?", (uid,)
    )
    last_gen_row = cursor.fetchone()
    last_generated_at = last_gen_row["last_gen"] if last_gen_row else None

    # ── Active vs total ──────────────────────────────────────
    cursor.execute(
        "SELECT status, COUNT(*) as cnt FROM projects WHERE user_id = ? GROUP BY status",
        (uid,)
    )
    status_counts = {row["status"]: row["cnt"] for row in cursor.fetchall()}
    active_count = status_counts.get("Active", 0)

    # ── Recent projects (last 4) ─────────────────────────────
    cursor.execute("""
        SELECT id, name, status, thumbnail, created_at, updated_at
        FROM projects WHERE user_id = ?
        ORDER BY updated_at DESC LIMIT 4
    """, (uid,))
    recent_rows = cursor.fetchall()
    recent_projects = []
    for row in recent_rows:
        recent_projects.append({
            "id": row["id"],
            "name": row["name"],
            "status": row["status"],
            "thumbnail": row["thumbnail"],
            "createdAt": row["created_at"],
            "updatedAt": row["updated_at"],
        })

    # ── All projects for charts ──────────────────────────────
    cursor.execute("""
        SELECT name, status, created_at, updated_at
        FROM projects WHERE user_id = ?
        ORDER BY created_at ASC
    """, (uid,))
    all_projects = cursor.fetchall()

    # Projects by month (last 6 months)
    from collections import defaultdict
    import re as _re
    month_counts: dict = defaultdict(int)
    for p in all_projects:
        ts = p["created_at"] or ""
        m = _re.match(r"(\d{4})-(\d{2})", ts)
        if m:
            label = f"{['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][int(m.group(2))]} {m.group(1)}"
            month_counts[label] += 1
    projects_by_month = [{"month": k, "count": v} for k, v in list(month_counts.items())[-6:]]

    status_distribution = [{"status": k, "count": v} for k, v in status_counts.items()]

    # ── Activity feed ────────────────────────────────────────
    # Derive from project created_at (generated) and updated_at (edited)
    activity = []
    for row in recent_rows:
        activity.append({
            "type": "generated",
            "name": row["name"],
            "at": row["created_at"],
            "icon": "sparkles",
        })
        if row["updated_at"] and row["updated_at"] != row["created_at"]:
            activity.append({
                "type": "edited",
                "name": row["name"],
                "at": row["updated_at"],
                "icon": "edit",
            })
    # Sort by timestamp desc and take top 8
    activity.sort(key=lambda x: x["at"] or "", reverse=True)
    activity = activity[:8]

    # ── AI Insights (dynamic, from real data) ───────────────
    insights = []
    if total_projects == 0:
        insights.append("Create your first website to start seeing insights here.")
    else:
        insights.append(f"You have {total_projects} project{'s' if total_projects != 1 else ''} in your workspace.")
        if active_count > 0:
            insights.append(f"{active_count} of your project{'s are' if active_count != 1 else ' is'} currently Active.")
        if recent_projects:
            insights.append(f"Most recently generated: \"{recent_projects[0]['name']}\".")
        if storage_kb > 0:
            insights.append(f"Your projects use {storage_kb} KB of storage.")

    conn.close()

    return {
        "stats": {
            "totalProjects": total_projects,
            "activeProjects": active_count,
            "storageKb": storage_kb,
            "accountAgeDays": account_age_days,
            "lastGeneratedAt": last_generated_at,
            "statusCounts": status_counts,
        },
        "recentProjects": recent_projects,
        "activity": activity,
        "insights": insights,
        "chartData": {
            "projectsByMonth": projects_by_month,
            "statusDistribution": status_distribution,
        },
    }


@router.get("/stats")
async def get_project_stats(current_user: dict = Depends(get_current_user)):
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT COUNT(*) as count FROM projects WHERE user_id = ?", (current_user["id"],))
    total_projects = cursor.fetchone()["count"]

    cursor.execute("SELECT data FROM projects WHERE user_id = ?", (current_user["id"],))

    total_components = 0
    for row in cursor.fetchall():
        try:
            data = json.loads(row["data"])
            comps = data.get("components", {})
            total_components += len(comps)
        except Exception:
            pass

    conn.close()
    return {
        "totalProjects": total_projects,
        "totalComponents": total_components,
        "avgGenerationTime": "~12s"
    }



@router.get("/")
async def get_projects(current_user: dict = Depends(get_current_user)):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('''
        SELECT id, name, status, thumbnail, created_at, updated_at
        FROM projects
        WHERE user_id = ?
        ORDER BY updated_at DESC
    ''', (current_user["id"],))

    projects = []
    for row in cursor.fetchall():
        projects.append({
            "id": row["id"],
            "name": row["name"],
            "status": row["status"],
            "thumbnail": row["thumbnail"],
            "date": row["updated_at"].split(" ")[0] if row["updated_at"] else "Just now"
        })
    conn.close()
    return projects


@router.post("/import")
async def import_project(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    try:
        contents = await file.read()
        data = json.loads(contents.decode("utf-8"))
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON file. Please upload a valid BuildiX project export.")

    if not isinstance(data, dict) or "components" not in data:
        raise HTTPException(status_code=400, detail="Invalid project format. File must contain a 'components' key.")

    project_id = str(uuid.uuid4())
    project_name = data.get("appName", data.get("name", file.filename or "Imported Project"))

    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO projects (id, user_id, name, status, data)
        VALUES (?, ?, ?, ?, ?)
    ''', (project_id, current_user["id"], project_name, "Active", json.dumps(data, ensure_ascii=False)))
    conn.commit()
    conn.close()

    return {"status": "success", "projectId": project_id, "name": project_name}


@router.get("/{project_id}")
async def get_project(project_id: str, current_user: dict = Depends(get_current_user)):
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute('''
        SELECT id, name, status, data, created_at, updated_at
        FROM projects
        WHERE id = ? AND user_id = ?
    ''', (project_id, current_user["id"]))
    row = cursor.fetchone()
    conn.close()

    if not row:
        raise HTTPException(status_code=404, detail="Project not found")

    try:
        data = json.loads(row["data"])
    except Exception:
        data = {}

    return {
        "id": row["id"],
        "name": row["name"],
        "status": row["status"],
        "date": row["updated_at"].split(" ")[0] if row["updated_at"] else "Just now",
        "data": data
    }


@router.post("/")
async def save_project(project: dict, current_user: dict = Depends(get_current_user)):
    # Support updates via POST if ID is passed
    project_id = project.get("id") or str(uuid.uuid4())
    project_name = project.get("appName", project.get("name", "Untitled Project"))
    thumbnail = project.get("thumbnail")

    conn = get_db()
    cursor = conn.cursor()
    
    # Check if project exists
    cursor.execute("SELECT id FROM projects WHERE id = ? AND user_id = ?", (project_id, current_user["id"]))
    existing = cursor.fetchone()
    
    if existing:
        if thumbnail is not None:
            cursor.execute('''
                UPDATE projects SET name = ?, data = ?, thumbnail = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ? AND user_id = ?
            ''', (project_name, json.dumps(project, ensure_ascii=False), thumbnail, project_id, current_user["id"]))
        else:
            cursor.execute('''
                UPDATE projects SET name = ?, data = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ? AND user_id = ?
            ''', (project_name, json.dumps(project, ensure_ascii=False), project_id, current_user["id"]))
    else:
        cursor.execute('''
            INSERT INTO projects (id, user_id, name, status, data, thumbnail)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', (project_id, current_user["id"], project_name, "Active", json.dumps(project, ensure_ascii=False), thumbnail))
        
    conn.commit()
    conn.close()

    return {"status": "success", "projectId": project_id, "name": project_name}

@router.put("/{project_id}")
async def update_project(project_id: str, updates: dict, current_user: dict = Depends(get_current_user)):
    conn = get_db()
    cursor = conn.cursor()
    
    cursor.execute("SELECT id, data FROM projects WHERE id = ? AND user_id = ?", (project_id, current_user["id"]))
    row = cursor.fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Project not found")
        
    # We can handle partial updates. For example, just thumbnail.
    thumbnail = updates.get("thumbnail")
    
    # If the updates include "data" or we just need to update metadata
    if "thumbnail" in updates:
        cursor.execute("UPDATE projects SET thumbnail = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", (thumbnail, project_id))
    
    # If it's a full project update
    if "components" in updates:
        project_name = updates.get("appName", updates.get("name", "Untitled Project"))
        cursor.execute("UPDATE projects SET name = ?, data = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?", (project_name, json.dumps(updates, ensure_ascii=False), project_id))

    conn.commit()
    conn.close()
    
    return {"status": "success"}


@router.delete("/{project_id}")
async def delete_project(project_id: str, current_user: dict = Depends(get_current_user)):
    conn = get_db()
    cursor = conn.cursor()

    cursor.execute("SELECT id FROM projects WHERE id = ? AND user_id = ?", (project_id, current_user["id"]))
    if not cursor.fetchone():
        conn.close()
        raise HTTPException(status_code=404, detail="Project not found")

    cursor.execute("DELETE FROM projects WHERE id = ? AND user_id = ?", (project_id, current_user["id"]))
    conn.commit()
    conn.close()

    return {"status": "success"}
