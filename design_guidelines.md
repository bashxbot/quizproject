# Code Quiz Post Generator - Design Guidelines

## Design Approach
**System-Based with Creative Expression**: Material Design principles (for dark theme mastery and component consistency) enhanced with cyberpunk/modern aesthetics for visual impact. This productivity tool requires efficiency while maintaining visual appeal for social media content.

## Core Design Elements

### Typography
- **Headings**: Inter Bold - 32px (H1), 24px (H2), 18px (H3)
- **Body Text**: Inter Regular - 16px (primary), 14px (secondary)
- **Code Display**: JetBrains Mono - 16px (monospace)
- **Font Loading**: Google Fonts CDN for Inter and JetBrains Mono

### Layout System
**Tailwind Spacing Units**: Use 2, 3, 4, 6, 8, 12, 16, 20, 24 for consistent rhythm
- **Component Padding**: p-4, p-6, p-8
- **Section Spacing**: gap-4, gap-6, gap-8
- **Border Radius**: rounded-lg (12px cards), rounded-md (8px inputs), rounded (6px buttons)

### Dashboard Layout Architecture
**Desktop (lg+)**: Split-pane layout
- Left Panel: 30% width (min-w-96), sticky editor controls
- Right Panel: 70% width, scrollable preview area

**Mobile (base)**: Stacked layout with tab navigation
- Tabs: "Edit" and "Preview" toggle
- Full-width panels

**Structure**:
```
Header: Sticky top bar (h-16) with logo, app name, theme toggle
Left Panel: Editor controls with 4 card sections
Right Panel: Control bar + centered preview canvas
```

### Color System (No Implementation - Framework Only)
**Core Palette Categories**:
- Primary gradient foundation
- Accent colors for CTAs and highlights  
- Dark/light mode neutrals
- Glass overlay values
- Border semi-transparent values

### Visual Effects Framework

**Glassmorphism Cards**:
- Frosted glass backdrop blur effect
- Semi-transparent backgrounds
- Subtle borders with transparency
- Multi-layer shadows for depth

**Neon Accent Strategy**:
- CTAs: Vibrant glowing effects on primary buttons
- Hover states: Intensity increase with shadow glow
- Active states: Slight pulsing animation
- Strategic placement on download button and active language cards

**Gradient Applications**:
- Background: Full viewport gradient overlay
- Buttons: Multi-stop gradients with hover shift
- Cards: Subtle gradient overlays on glass panels

### Component Library

**Header Component**:
- Height: h-16, glassmorphism effect
- Left: Logo + "Code Quiz Generator" text
- Right: Theme toggle icon button + optional user menu

**Editor Panel Cards** (4 sections):

1. **Content Card**: Title input, code textarea with line numbers, character counter, clear button
2. **Options Card**: Dynamic list (max 26), add button (+ icon), remove buttons (× icon with red hover), smooth height animations
3. **Customization Card**: Language grid (6 columns on desktop, 3 on tablet, 2 on mobile), handle input with toggle switch
4. **Export Card**: Template dropdown, aspect ratio buttons (3-button group), large gradient download button

**Preview Panel**:
- **Control Bar**: Template selector, aspect ratio inline buttons, zoom controls (+/-, fit), fullscreen toggle
- **Preview Canvas**: Centered container with scale transform, border, shadow, scrollable overflow
- **Loading States**: Spinner overlay during generation

**Language Selector Grid**:
- Cards with logo icon (top), language name (bottom)
- Hover: Lift effect (translateY -2px) + shadow increase
- Active: Border accent + scale 1.05
- 18 languages: Python, JavaScript, Java, C++, C#, Ruby, PHP, Swift, Go, Rust, Kotlin, TypeScript, C, R, Perl, Scala, Haskell, Dart

### Animations (Framer Motion)

**Page Load**: Fade in (0.3s) + slight slide up
**Card Hover**: Transform translateY(-2px) + shadow transition (0.2s)
**Button Clicks**: Scale 0.95 feedback (0.1s)
**Option Add/Remove**: Fade + height animation (0.2s)
**Template Switch**: Cross-fade between previews (0.3s)
**Language Selection**: Scale + border animation (0.15s)

### Template Design Framework
Each of 10 templates requires:
- Unique gradient background or solid with pattern
- Distinct title styling with custom positioning
- Code block container with custom borders/shadows
- Options styling with unique bullet/numbering
- Language logo integration (corner or header placement)
- Handle placement (bottom right or bottom center)
- Proper text contrast ratios for accessibility

### Responsive Breakpoints
- Mobile: base (< 768px) - Stacked layout, full-width cards
- Tablet: md (768px+) - Side-by-side with narrower left panel (25%)
- Desktop: lg (1024px+) - Full split-pane (30/70)

### Icons
**Library**: Lucide React via npm
- Download, Plus, X, Sun, Moon, Maximize, ZoomIn, ZoomOut, Copy, Check icons

### Accessibility
- Focus states: Ring offset with brand color
- Label associations for all inputs
- Keyboard navigation support
- ARIA labels for icon buttons
- Contrast ratios meeting WCAG AA standards