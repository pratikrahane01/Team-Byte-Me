"""
This file contains high-quality, hardcoded React component templates
that serve as known-good starting points for the generation process.
"""

CALCULATOR_TEMPLATE = """
import React, { useState } from 'react';
import { Plus, Minus, X, Divide, Percent, PlusMinus, Delete } from 'lucide-react';

export default function App() {
  const [display, setDisplay] = useState('0');
  const [currentValue, setCurrentValue] = useState(null);
  const [operator, setOperator] = useState(null);
  const [inTyping, setInTyping] = useState(true);

  const handleNumberClick = (num) => {
    if (inTyping) {
      setDisplay(display === '0' ? String(num) : display + num);
    } else {
      setDisplay(String(num));
      setInTyping(true);
    }
  };

  const handleOperatorClick = (nextOperator) => {
    const inputValue = parseFloat(display);

    if (currentValue === null) {
      setCurrentValue(inputValue);
    } else if (operator) {
      const result = calculate();
      setCurrentValue(result);
      setDisplay(String(result));
    }

    setInTyping(false);
    setOperator(nextOperator);
  };

  const calculate = () => {
    const inputValue = parseFloat(display);
    if (operator === '+') return currentValue + inputValue;
    if (operator === '-') return currentValue - inputValue;
    if (operator === '*') return currentValue * inputValue;
    if (operator === '/') return currentValue / inputValue;
    return inputValue;
  };

  const handleEqualClick = () => {
    if (!operator) return;
    const result = calculate();
    setCurrentValue(result);
    setDisplay(String(result));
    setOperator(null);
    setInTyping(false);
  };

  const handleClear = () => {
    setDisplay('0');
    setCurrentValue(null);
    setOperator(null);
    setInTyping(true);
  };

  const handleSpecialOperator = (op) => {
    const value = parseFloat(display);
    if (op === 'percent') setDisplay(String(value / 100));
    if (op === 'negate') setDisplay(String(value * -1));
    if (op === 'backspace') setDisplay(display.length > 1 ? display.slice(0, -1) : '0');
  };

  const Button = ({ onClick, children, className = '' }) => (
    <button
      onClick={onClick}
      className={`rounded-full flex items-center justify-center text-3xl font-light focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-cyan-400 transition-all duration-200 ${className}`}
      style={{ width: '72px', height: '72px' }}
    >
      {children}
    </button>
  );

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center font-sans">
      <div className="w-96 p-6 bg-black rounded-3xl shadow-2xl border border-gray-700/50">
        <div className="text-white text-7xl font-thin text-right mb-6 pr-2 h-24 overflow-hidden text-ellipsis">
          {display}
        </div>
        <div className="grid grid-cols-4 gap-4">
          <Button onClick={handleClear} className="bg-gray-600 text-white hover:bg-gray-500">AC</Button>
          <Button onClick={() => handleSpecialOperator('negate')} className="bg-gray-600 text-white hover:bg-gray-500"><PlusMinus size={28} /></Button>
          <Button onClick={() => handleSpecialOperator('percent')} className="bg-gray-600 text-white hover:bg-gray-500"><Percent size={28} /></Button>
          <Button onClick={() => handleOperatorClick('/')} className={`bg-cyan-500 text-white hover:bg-cyan-400 ${operator === '/' ? 'ring-2 ring-white' : ''}`}><Divide size={28} /></Button>

          {[7, 8, 9].map(num => <Button key={num} onClick={() => handleNumberClick(num)} className="bg-gray-800 text-white hover:bg-gray-700">{num}</Button>)}
          <Button onClick={() => handleOperatorClick('*')} className={`bg-cyan-500 text-white hover:bg-cyan-400 ${operator === '*' ? 'ring-2 ring-white' : ''}`}><X size={28} /></Button>

          {[4, 5, 6].map(num => <Button key={num} onClick={() => handleNumberClick(num)} className="bg-gray-800 text-white hover:bg-gray-700">{num}</Button>)}
          <Button onClick={() => handleOperatorClick('-')} className={`bg-cyan-500 text-white hover:bg-cyan-400 ${operator === '-' ? 'ring-2 ring-white' : ''}`}><Minus size={28} /></Button>

          {[1, 2, 3].map(num => <Button key={num} onClick={() => handleNumberClick(num)} className="bg-gray-800 text-white hover:bg-gray-700">{num}</Button>)}
          <Button onClick={() => handleOperatorClick('+')} className={`bg-cyan-500 text-white hover:bg-cyan-400 ${operator === '+' ? 'ring-2 ring-white' : ''}`}><Plus size={28} /></Button>

          <button onClick={() => handleNumberClick(0)} className="col-span-2 rounded-full bg-gray-800 text-white text-3xl font-light text-left pl-8 hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-cyan-400 transition-all duration-200">0</button>
          <Button onClick={() => handleNumberClick('.')} className="bg-gray-800 text-white hover:bg-gray-700">.</Button>
          <Button onClick={handleEqualClick} className="bg-cyan-500 text-white hover:bg-cyan-400">=</Button>
        </div>
      </div>
    </div>
  );
}
"""

FRONTEND_TEMPLATES = [
    {
        "id": "saas-landing",
        "name": "SaaS Landing Page",
        "category": "Marketing",
        "desc": "A stunning SaaS product landing page with hero section, features grid, pricing table, and CTA buttons.",
        "icon": "LayoutTemplate",
        "color": "from-violet-600 to-indigo-700",
        "prompt": "Build a premium SaaS product landing page. Include: animated hero with gradient headline and CTA, feature cards grid with icons and descriptions, social proof / testimonials section, 3-tier pricing table with highlighted plan, FAQ accordion, and footer with newsletter signup. Use a dark theme with violet/indigo gradients.",
    },
    {
        "id": "ai-startup",
        "name": "AI Startup Website",
        "category": "Technology",
        "desc": "Futuristic AI company website with animated backgrounds, product demos, and investor-ready sections.",
        "icon": "Sparkles",
        "color": "from-cyan-500 to-blue-700",
        "prompt": "Build a futuristic AI startup website. Include: hero with animated particle background and bold headline about AI, 'How it works' 3-step section, interactive product demo widget, metrics/stats counter section, team grid, integration logos, and a CTA section. Use a dark theme with cyan/blue neon accents.",
    },
    {
        "id": "portfolio",
        "name": "Portfolio Website",
        "category": "Personal",
        "desc": "A sleek developer/designer portfolio with project showcase, skills, and contact form.",
        "icon": "User",
        "color": "from-rose-500 to-pink-700",
        "prompt": "Build a stunning personal portfolio website for a full-stack developer. Include: hero with name, role, and animated typing effect, about section with photo placeholder and bio, skills grid with progress bars, featured projects with hover cards showing tech stack tags, timeline for work experience, and a contact form. Use a dark modern theme with rose/pink accents.",
    },
    {
        "id": "restaurant",
        "name": "Restaurant Website",
        "category": "Food & Beverage",
        "desc": "Elegant restaurant website with menu, reservations, gallery, and location sections.",
        "icon": "UtensilsCrossed",
        "color": "from-amber-500 to-orange-600",
        "prompt": "Build an elegant restaurant website. Include: cinematic hero with restaurant name and 'Reserve a Table' CTA, tabbed menu section (Starters, Mains, Desserts, Drinks) with dish cards showing name, description, and price, photo gallery grid, reservation form with date/time/guests picker, chef's story section, and Google Maps embed placeholder. Use a warm, dark theme with amber/gold accents.",
    },
    {
        "id": "ecommerce",
        "name": "E-commerce Store",
        "category": "Commerce",
        "desc": "Full-featured online store with product grid, cart, filters, and checkout flow.",
        "icon": "ShoppingCart",
        "color": "from-emerald-500 to-teal-700",
        "prompt": "Build a premium e-commerce store for a fashion brand. Include: hero banner with sale promotion, product grid with category filter tabs (All, New, Sale, Men, Women), product cards with image placeholder, name, price, rating, and Add to Cart button, a slide-out cart drawer with quantity controls and total, and checkout button. Use a dark modern theme with emerald green accents.",
    },
    {
        "id": "agency",
        "name": "Agency Website",
        "category": "Business",
        "desc": "Modern digital agency site with services, portfolio, team, and case studies.",
        "icon": "Briefcase",
        "color": "from-slate-600 to-gray-800",
        "prompt": "Build a modern digital agency website. Include: bold hero with video-background placeholder and animated text, services section (Web Design, Branding, SEO, Marketing) with icon cards, portfolio grid with hover overlays showing project name and category, animated number stats (projects delivered, clients, years), team member cards with social links, and a contact section with form. Use a dark professional theme with subtle grid backgrounds.",
    },
    {
        "id": "blog",
        "name": "Blog Platform",
        "category": "Content",
        "desc": "Clean blogging platform with post cards, categories, newsletter, and article reader.",
        "icon": "BookOpen",
        "color": "from-purple-500 to-fuchsia-700",
        "prompt": "Build a modern blog platform. Include: sticky header with logo, nav links, and search bar, featured post hero card with category tag/read time/author, blog post grid with thumbnail placeholders, title, excerpt, date, and author avatar, sidebar with categories list and newsletter signup, and a mock single article page when a card is clicked. Use a dark theme with purple accents.",
    },
    {
        "id": "dashboard-ui",
        "name": "Dashboard UI",
        "category": "Analytics",
        "desc": "Data-rich analytics dashboard with charts, tables, KPI cards, and live metrics.",
        "icon": "BarChart3",
        "color": "from-blue-600 to-violet-700",
        "prompt": "Build a premium SaaS analytics dashboard. Include: sidebar navigation with icons (Overview, Analytics, Users, Revenue, Settings), top bar with search and user avatar, 4 KPI stat cards (Revenue, Users, Conversion Rate, Churn) with trend indicators, a bar chart for monthly revenue (use SVG or CSS bars), a data table of recent transactions with status badges, and a donut chart for traffic sources. Dark theme with blue/violet accents.",
    },
    {
        "id": "event",
        "name": "Event Website",
        "category": "Events",
        "desc": "Conference or event page with countdown timer, speaker cards, schedule, and ticketing.",
        "icon": "Calendar",
        "color": "from-red-500 to-orange-600",
        "prompt": "Build an event conference website. Include: hero with event name, date/location, and a live countdown timer to the event date, speaker grid with photo placeholders, name, title, and company, multi-day schedule/agenda tabs with talk cards showing time and speaker, 3-tier ticket pricing section (Early Bird, Standard, VIP) with a Buy Ticket CTA, sponsors logo row, and venue map placeholder. Use a bold dark theme with red/orange energy.",
    },
    {
        "id": "fitness",
        "name": "Fitness Website",
        "category": "Health",
        "desc": "Gym or fitness app landing page with workout plans, class schedule, and membership pricing.",
        "icon": "Dumbbell",
        "color": "from-lime-500 to-green-700",
        "prompt": "Build a premium fitness gym website. Include: high-energy hero with gym background image placeholder and 'Start Your Journey' CTA, featured workout programs grid (Weight Training, HIIT, Yoga, Cardio) with difficulty badges, weekly class schedule as an interactive table, membership plans (Basic, Pro, Elite) with feature lists, trainer profiles with specialisation tags, before/after testimonials section, and a BMI calculator widget. Use a dark athletic theme with lime green accents.",
    },
]

TEMPLATES = {
    "calculator": {
        "appName": "Calculator",
        "description": "A fully functional calculator with a modern dark theme.",
        "code": CALCULATOR_TEMPLATE,
    }
}

def get_all_templates():
    """Returns a list of all available templates for the frontend gallery."""
    return FRONTEND_TEMPLATES

def get_template_by_id(template_id: str):
    """Returns the full data for a single code template by its ID."""
    return TEMPLATES.get(template_id)

