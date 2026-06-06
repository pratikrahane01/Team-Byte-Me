from fastapi import APIRouter
import time

router = APIRouter(prefix="/api/templates", tags=["templates"])

# Professional template database — preview_url points to local /templates/*.png
templates_db = [
    {
        "id": 1,
        "name": "SaaS Landing Page",
        "category": "Technology",
        "icon": "LayoutTemplate",
        "difficulty": "Beginner",
        "tags": ["landing", "saas", "marketing", "hero"],
        "desc": "Modern SaaS product landing with hero section, feature grid, pricing table, testimonials, and CTA.",
        "color": "from-violet-600 to-indigo-600",
        "preview_url": "/templates/saas-landing.png",
        "prompt": "Build a premium SaaS landing page with: a dark hero section with headline, subtext, and two CTA buttons (Get Started + Watch Demo); a features grid (6 features with icons); a pricing section with 3 tiers (Free, Pro, Enterprise); a testimonials carousel; and a footer with links. Use a dark purple/indigo color scheme. Make it look like a top-tier product like Linear or Notion."
    },
    {
        "id": 2,
        "name": "AI Startup Website",
        "category": "Technology",
        "icon": "Sparkles",
        "difficulty": "Intermediate",
        "tags": ["ai", "startup", "tech", "animated"],
        "desc": "Futuristic AI company website with animated gradient hero, product demo section, and trust badges.",
        "color": "from-cyan-500 to-blue-600",
        "preview_url": "/templates/ai-startup.png",
        "prompt": "Create a cutting-edge AI startup website with: an animated hero section with particle effects and gradient headline saying 'The Future of AI'; a live demo section showing an AI chat interface; a how-it-works section (3 steps); an integrations/tech stack section with logos; a stats section (10M users, 99.9% uptime, etc); and a dark footer. Use cyan-to-blue gradients throughout."
    },
    {
        "id": 3,
        "name": "Portfolio Website",
        "category": "Personal",
        "icon": "User",
        "difficulty": "Beginner",
        "tags": ["portfolio", "freelance", "developer", "creative"],
        "desc": "Clean developer or designer portfolio with project showcase, skills, and contact section.",
        "color": "from-rose-500 to-pink-600",
        "preview_url": "/templates/portfolio.png",
        "prompt": "Build a personal portfolio website for a full-stack developer: hero with name, title, and avatar placeholder; animated skills/tech stack section; project cards grid (6 projects with screenshots placeholders, stack badges, and live/GitHub links); work experience timeline; about section; and contact form. Use a minimal dark theme with accent colors."
    },
    {
        "id": 4,
        "name": "Restaurant Website",
        "category": "Food & Beverage",
        "icon": "UtensilsCrossed",
        "difficulty": "Beginner",
        "tags": ["restaurant", "food", "menu", "booking"],
        "desc": "Elegant restaurant site with menu, online reservation system, gallery, and location map.",
        "color": "from-amber-500 to-orange-600",
        "preview_url": "/templates/restaurant.png",
        "prompt": "Design a premium restaurant website for 'La Maison' fine dining: full-screen hero with parallax food photography; interactive menu with categories (Starters, Mains, Desserts, Drinks); online reservation form with date/time picker and party size; chef's special section; gallery grid with food photography; opening hours sidebar; and Google Maps embed. Use warm amber and cream tones."
    },
    {
        "id": 5,
        "name": "E-commerce Store",
        "category": "Commerce",
        "icon": "ShoppingCart",
        "difficulty": "Advanced",
        "tags": ["shop", "products", "cart", "checkout"],
        "desc": "Full-featured online store with product grid, filters, cart sidebar, and a checkout flow.",
        "color": "from-emerald-500 to-green-600",
        "preview_url": "/templates/ecommerce.png",
        "prompt": "Build a modern e-commerce store for 'Nova Store': sticky navbar with cart badge; hero banner with promotional text; product grid (12 items with image, name, price, rating, and Add to Cart button); left-sidebar filters (category, price range, rating, color); product quick-view modal; slide-out cart drawer; and a multi-step checkout page (cart → shipping → payment → confirmation). Use a clean white/dark theme."
    },
    {
        "id": 6,
        "name": "Agency Website",
        "category": "Business",
        "icon": "Briefcase",
        "difficulty": "Intermediate",
        "tags": ["agency", "creative", "services", "case-study"],
        "desc": "Creative agency showcase with animated case studies, team profiles, and service offerings.",
        "color": "from-slate-600 to-gray-700",
        "preview_url": "/templates/agency.png",
        "prompt": "Create a top-tier digital agency website for 'Apex Studio': bold hero with large typography and reel button; services section (Branding, Development, Strategy, Motion); case studies with full-width images and hover overlays; team grid with profile cards; awards/recognitions bar; client logos; and a contact section with split layout. Use a monochrome dark/white high-contrast design."
    },
    {
        "id": 7,
        "name": "Fitness & Gym",
        "category": "Health",
        "icon": "Dumbbell",
        "difficulty": "Beginner",
        "tags": ["fitness", "gym", "workout", "health"],
        "desc": "High-energy gym landing page with class schedules, trainer profiles, and membership plans.",
        "color": "from-lime-500 to-green-600",
        "preview_url": "/templates/fitness.png",
        "prompt": "Design an energetic gym/fitness website for 'APEX Fitness': full-screen video hero background with headline and join CTA; class schedule table (Monday–Sunday, time slots, class names); trainer profile cards (4 trainers with photo, specialization, ratings); membership plan comparison (Basic, Premium, Elite); before/after testimonials; BMI calculator widget; and a dark navbar with neon green accents."
    },
    {
        "id": 8,
        "name": "Healthcare Clinic",
        "category": "Health",
        "icon": "Sparkles",
        "difficulty": "Intermediate",
        "tags": ["healthcare", "clinic", "medical", "appointment"],
        "desc": "Professional medical clinic site with doctor profiles, service listings, and appointment booking.",
        "color": "from-sky-500 to-blue-600",
        "preview_url": "/templates/healthcare.png",
        "prompt": "Build a professional healthcare clinic website for 'MedCore Clinic': clean hero with appointment booking CTA; departments/specializations grid (Cardiology, Dermatology, etc.); doctor profile cards with photo, specialty, experience, ratings; online appointment booking form with specialty selector and calendar; insurance/accepted plans section; patient testimonials; and emergency contact banner. Use a clean blue/white medical theme."
    },
    {
        "id": 9,
        "name": "Event & Conference",
        "category": "Events",
        "icon": "Calendar",
        "difficulty": "Intermediate",
        "tags": ["event", "conference", "tickets", "schedule"],
        "desc": "Dynamic event page with countdown timer, speaker lineup, schedule, and ticket purchase flow.",
        "color": "from-red-500 to-rose-600",
        "preview_url": "/templates/event.png",
        "prompt": "Create an exciting tech conference website for 'TechSummit 2025': animated hero with live countdown timer; keynote speakers grid (8 speakers with photo, name, company, topic); multi-track schedule table (Day 1 & Day 2, 6 sessions each); ticket tiers (Free, Standard, VIP) with purchase buttons; venue info with embedded map; sponsor logos tier; and a FAQ accordion. Use bold red/dark theme with gradient accents."
    },
    {
        "id": 10,
        "name": "Analytics Dashboard",
        "category": "Analytics",
        "icon": "BarChart3",
        "difficulty": "Advanced",
        "tags": ["dashboard", "analytics", "charts", "data"],
        "desc": "Data-rich admin dashboard with charts, KPI cards, activity logs, and real-time metrics.",
        "color": "from-blue-600 to-violet-600",
        "preview_url": "/templates/analytics-dashboard.png",
        "prompt": "Build a premium analytics dashboard: dark sidebar with navigation (Overview, Revenue, Users, Reports, Settings); top navbar with search, notifications, avatar; KPI cards row (Revenue $124K ↑12%, Active Users 8.4K ↑5%, Conversion 3.2% ↓1%, Churn 0.8%); full-width line chart (monthly revenue trend, 12 months); bar chart (weekly active users); donut chart (traffic sources); recent orders table; and a real-time activity feed. Dark blue/violet theme."
    },
]

@router.get("/")
async def get_templates():
    time.sleep(0.3)
    return templates_db

