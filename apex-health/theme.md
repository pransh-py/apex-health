# Apex Health - Theme & Design Tokens

This document extracts the core design system from the Apex Health landing page so you can apply it consistently across your frontend dashboards.

## 1. Color Palette

### Brand Colors
- **Primary Blue:** `#0084FF` (Used for primary actions, active states, and primary gradients)
- **Accent Orange:** `#FF801E` (Used for warnings, secondary actions, ratings, and secondary gradients)

### Neutral Palette (Tailwind `slate`)
- **Backgrounds:** `white` (`#FFFFFF`), `slate-50` (`#F8FAFC`)
- **Text (Headings):** `slate-900` (`#0F172A`)
- **Text (Body):** `slate-500` (`#64748B`)
- **Text (Muted):** `slate-400` (`#94A3B8`)
- **Borders/Dividers:** `black/5` (`rgba(0,0,0,0.05)`)

---

## 2. Typography

- **Headings:** `Fustat` (Google Font)
  - Weights: Bold (700)
  - Tracking: Tight (`tracking-tight` or `tracking-[-2px]` for massive hero text)
- **Body:** System Sans / Inter
  - Weights: Medium (500), Regular (400)

---

## 3. Tailwind Configuration (`tailwind.config.js` / `index.css`)

If you are using Tailwind CSS v4, add these to your `index.css`:

```css
@theme {
  --color-primary: #0084FF;
  --color-accent: #FF801E;
  --font-fustat: 'Fustat', sans-serif;
}
```

If you are using Tailwind CSS v3, add this to your `tailwind.config.js`:

```javascript
module.exports = {
  theme: {
    extend: {
      colors: {
        primary: '#0084FF',
        accent: '#FF801E',
      },
      fontFamily: {
        fustat: ['Fustat', 'sans-serif'],
      }
    }
  }
}
```

---

## 4. Core UI Components & Utility Classes

### Glassmorphism Card
Used for standard dashboard widgets and feature cards.
```html
<div className="bg-white/40 backdrop-blur-xl border border-black/5 rounded-[24px] p-8 shadow-sm">
  <!-- Content -->
</div>
```

### Solid Dashboard Card
Used for data-heavy dashboard panels.
```html
<div className="bg-white border border-black/5 p-10 rounded-[32px] shadow-sm">
  <!-- Content -->
</div>
```

### Icon Containers
Used to highlight icons inside cards.
```html
<!-- Primary Blue Icon Container -->
<div className="w-12 h-12 bg-[#0084FF]/10 rounded-2xl flex items-center justify-center text-[#0084FF]">
  <Icon />
</div>

<!-- Accent Orange Icon Container -->
<div className="w-12 h-12 bg-[#FF801E]/10 rounded-2xl flex items-center justify-center text-[#FF801E]">
  <Icon />
</div>
```

### Section Titles
```html
<h2 className="text-3xl md:text-5xl font-fustat font-bold mb-6 text-slate-900 leading-tight tracking-tight">
  Dashboard Title
</h2>
<p className="text-slate-500 text-lg leading-relaxed">
  Dashboard subtitle or description.
</p>
```

### Background Orbs (Decorative)
Used to add depth behind dashboard layouts.
```html
<div className="absolute rounded-full blur-[120px] pointer-events-none -z-10 opacity-20 w-[500px] h-[500px] bg-[#0084FF] top-0 left-0" />
```

---

## 5. Spacing & Border Radius

- **Border Radius:** The design heavily favors large, friendly border radii.
  - Buttons/Small elements: `rounded-xl` (12px) or `rounded-2xl` (16px)
  - Standard Cards: `rounded-[24px]`
  - Large Panels: `rounded-[32px]` or `rounded-[40px]`
- **Shadows:** Very subtle shadows (`shadow-sm`) combined with borders (`border-black/5`) to create depth without heaviness.
