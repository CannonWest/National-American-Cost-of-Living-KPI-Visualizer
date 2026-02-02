# State Comparison Dashboard - Design System

## Overview

A comprehensive, responsive dashboard for comparing US states across multiple metrics including cost of living, quality of life, economic indicators, and political leanings.

---

## Design Principles

### 1. Clarity First
- Data should be immediately understandable
- Use consistent visual encoding
- Prioritize readability over decoration

### 2. Progressive Disclosure
- Show essential information first
- Reveal details on demand
- Maintain context during exploration

### 3. Responsive by Design
- Mobile-first approach
- Touch-friendly interactions
- Optimized layouts for each breakpoint

### 4. Accessible
- WCAG 2.1 AA compliance
- Keyboard navigation support
- Screen reader compatibility

---

## Color System

### Primary Palette
```
Primary Blue:      #2563EB (actions, links, active states)
Primary Dark:      #1D4ED8 (hover states)
Primary Light:     #DBEAFE (backgrounds, badges)

Secondary Teal:    #0D9488 (secondary actions, accents)
Secondary Dark:    #0F766E (hover states)
```

### Semantic Colors
```
Success:           #10B981 (positive trends, good ratings)
Warning:           #F59E0B (caution, medium ratings)
Danger:            #EF4444 (negative trends, poor ratings)
Info:              #3B82F6 (informational)
```

### Neutral Grayscale
```
Gray 900:          #111827 (primary text)
Gray 700:          #374151 (secondary text)
Gray 500:          #6B7280 (placeholder, disabled)
Gray 300:          #D1D5DB (borders)
Gray 100:          #F3F4F6 (light backgrounds)
Gray 50:           #F9FAFB (page background)
```

### Data Visualization Colors
```
Chart 1: #2563EB (Blue)
Chart 2: #0D9488 (Teal)
Chart 3: #8B5CF6 (Purple)
Chart 4: #F59E0B (Amber)
Chart 5: #EF4444 (Red)
Chart 6: #10B981 (Green)
Chart 7: #EC4899 (Pink)
Chart 8: #6366F1 (Indigo)
```

### Political Lean Colors
```
Democrat:          #3B82F6
Republican:        #EF4444
Swing:             #8B5CF6
Independent:       #6B7280
```

---

## Typography

### Font Stack
```css
font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
```

### Type Scale

| Level | Size | Weight | Line Height | Usage |
|-------|------|--------|-------------|-------|
| H1 | 2rem (32px) | 700 | 1.2 | Page titles |
| H2 | 1.5rem (24px) | 600 | 1.3 | Section headers |
| H3 | 1.25rem (20px) | 600 | 1.4 | Card titles |
| H4 | 1.125rem (18px) | 600 | 1.4 | Subsection headers |
| Body | 1rem (16px) | 400 | 1.5 | Primary content |
| Body Small | 0.875rem (14px) | 400 | 1.5 | Secondary content |
| Caption | 0.75rem (12px) | 500 | 1.4 | Labels, metadata |

---

## Spacing System

### Base Unit: 4px

| Token | Value | Usage |
|-------|-------|-------|
| space-1 | 4px | Tight spacing |
| space-2 | 8px | Icon padding |
| space-3 | 12px | Component internal |
| space-4 | 16px | Standard padding |
| space-5 | 20px | Card padding |
| space-6 | 24px | Section padding |
| space-8 | 32px | Large gaps |
| space-10 | 40px | Section separators |
| space-12 | 48px | Major sections |

---

## Component Library

### Buttons

#### Primary Button
```
Background: #2563EB
Text: #FFFFFF
Padding: 10px 16px
Border Radius: 6px
Font Weight: 500
Hover: #1D4ED8
Active: #1E40AF
Disabled: #93C5FD (bg), #FFFFFF (text)
```

#### Secondary Button
```
Background: #FFFFFF
Border: 1px solid #D1D5DB
Text: #374151
Padding: 10px 16px
Border Radius: 6px
Hover: #F9FAFB
```

#### Ghost Button
```
Background: transparent
Text: #2563EB
Padding: 10px 16px
Hover: #DBEAFE (background)
```

#### Icon Button
```
Size: 40px x 40px
Border Radius: 8px
Background: transparent
Hover: #F3F4F6
Active: #E5E7EB
```

### Cards

#### Standard Card
```
Background: #FFFFFF
Border Radius: 12px
Shadow: 0 1px 3px rgba(0,0,0,0.1)
Padding: 20px
Border: 1px solid #E5E7EB
```

#### Hover State
```
Shadow: 0 4px 6px rgba(0,0,0,0.1)
Transform: translateY(-2px)
Transition: all 200ms ease
```

#### Comparison Card
```
Background: #FFFFFF
Border Radius: 12px
Shadow: 0 2px 4px rgba(0,0,0,0.1)
Border Left: 4px solid [state-color]
Padding: 16px
```

### Inputs

#### Text Input
```
Height: 44px
Padding: 10px 14px
Border: 1px solid #D1D5DB
Border Radius: 8px
Font Size: 16px (mobile), 14px (desktop)
Focus: 2px solid #2563EB ring
Placeholder: #9CA3AF
```

#### Select/Dropdown
```
Height: 44px
Padding: 10px 14px
Border: 1px solid #D1D5DB
Border Radius: 8px
Background: #FFFFFF
Chevron: #6B7280
```

#### Range Slider
```
Track Height: 6px
Track Color: #E5E7EB
Active Track: #2563EB
Thumb Size: 20px
Thumb Color: #FFFFFF
Thumb Border: 2px solid #2563EB
Thumb Shadow: 0 2px 4px rgba(0,0,0,0.1)
```

### Navigation

#### Tab Navigation
```
Height: 48px
Background: #F9FAFB
Border Bottom: 1px solid #E5E7EB
Active Tab: #2563EB (text), #FFFFFF (bg)
Inactive Tab: #6B7280 (text)
Tab Padding: 12px 20px
```

#### Mobile Navigation
```
Height: 56px
Background: #FFFFFF
Shadow: 0 -2px 10px rgba(0,0,0,0.1)
Icon Size: 24px
Active: #2563EB
Inactive: #9CA3AF
```

### Badges

#### Status Badge
```
Padding: 4px 10px
Border Radius: 9999px
Font Size: 12px
Font Weight: 500
```

Variants:
- Success: bg-green-100, text-green-800
- Warning: bg-amber-100, text-amber-800
- Danger: bg-red-100, text-red-800
- Info: bg-blue-100, text-blue-800
- Neutral: bg-gray-100, text-gray-800

---

## Layout System

### Grid

#### Desktop (>1024px)
```
Container: max-width 1440px, centered
Main Content: 75% width
Sidebar: 25% width
Gutter: 24px
```

#### Tablet (640-1024px)
```
Container: 100% width, 24px padding
Main Content: 65% width
Sidebar: 35% width
Gutter: 16px
```

#### Mobile (<640px)
```
Container: 100% width, 16px padding
Single column layout
Sidebar becomes bottom sheet
Gutter: 16px
```

### Breakpoints
```
sm: 640px
md: 768px
lg: 1024px
xl: 1280px
2xl: 1536px
```

---

## Dashboard Layout

### Header
```
Height: 64px (desktop), 56px (mobile)
Background: #FFFFFF
Border Bottom: 1px solid #E5E7EB
Position: sticky, top: 0
Z-Index: 50
Shadow on scroll: 0 2px 4px rgba(0,0,0,0.05)
```

Components:
- Logo (left)
- Navigation tabs (center, desktop only)
- Search bar (center-right)
- Compare cart button (right)
- Mobile menu toggle (right, mobile only)

### Main Content Area
```
Background: #F9FAFB
Min Height: calc(100vh - 64px - 200px)
Padding: 24px
```

### Sidebar
```
Width: 280px (desktop)
Background: #FFFFFF
Border Right: 1px solid #E5E7EB
Padding: 20px
Position: sticky, top: 64px
Height: calc(100vh - 64px)
Overflow: auto
```

Mobile: Bottom sheet with slide-up animation

### Footer
```
Background: #FFFFFF
Border Top: 1px solid #E5E7EB
Padding: 40px 24px
Text Color: #6B7280
Font Size: 14px
```

---

## Interaction Patterns

### Hover States
```
Transition: all 150ms ease-in-out
Cards: shadow increase, slight lift
Buttons: background color change
Links: underline, color change
Table rows: background highlight
```

### Focus States
```
Outline: 2px solid #2563EB
Outline Offset: 2px
Border Radius: inherit
```

### Active States
```
Transform: scale(0.98)
Background: darker shade
```

### Loading States
```
Skeleton: animated gradient #E5E7EB to #F3F4F6
Spinner: 24px, #2563EB, 1s rotation
Progress Bar: 4px height, #2563EB
```

---

## Animation Guidelines

### Durations
```
Fast: 150ms (micro-interactions)
Normal: 200ms (standard transitions)
Slow: 300ms (page transitions, modals)
```

### Easing
```
Standard: cubic-bezier(0.4, 0, 0.2, 1)
Enter: cubic-bezier(0, 0, 0.2, 1)
Exit: cubic-bezier(0.4, 0, 1, 1)
Bounce: cubic-bezier(0.68, -0.55, 0.265, 1.55)
```

### Common Animations

#### Modal/Sheet
```
Enter: opacity 0→1, translateY 100%→0
Exit: opacity 1→0, translateY 0→100%
Duration: 300ms
```

#### Card Hover
```
transform: translateY(-2px)
box-shadow: 0 4px 12px rgba(0,0,0,0.15)
Duration: 200ms
```

#### Tab Switch
```
Active indicator: slide animation
Content: fade 150ms
```

---

## Data Visualization

### Charts

#### Bar Chart
```
Bar Width: 24px (desktop), 16px (mobile)
Bar Gap: 8px
Corner Radius: 4px
Grid Lines: #E5E7EB, 1px
Axis Text: 12px, #6B7280
```

#### Line Chart
```
Line Width: 2px
Point Size: 6px (hover: 10px)
Grid Lines: #E5E7EB, 1px dashed
Area Fill: 10% opacity
```

#### Radar/Spider Chart
```
Grid: #E5E7EB, 1px
Axis Labels: 12px, #374151
Fill: 20% opacity
Stroke: 2px
```

#### Heatmap
```
Cell Size: 32px x 32px
Cell Gap: 2px
Corner Radius: 4px
```

### Tables

#### Data Table
```
Header Background: #F9FAFB
Header Text: 12px, #374151, uppercase, 600
Row Height: 56px
Row Border: 1px solid #E5E7EB
Cell Padding: 16px
Stripe: #F9FAFB (every other row)
Hover: #F3F4F6
```

#### Sortable Headers
```
Sort Icon: 16px, #9CA3AF (inactive), #2563EB (active)
Hover: background #F3F4F6
```

---

## State Comparison Cart

### Cart Button
```
Position: fixed, bottom-right (mobile), header (desktop)
Size: 56px (mobile), auto (desktop)
Background: #2563EB
Text: #FFFFFF
Badge: red circle with count
```

### Comparison Panel
```
Width: 400px (desktop), 100% (mobile)
Height: 100vh (desktop), 85vh (mobile)
Background: #FFFFFF
Shadow: -4px 0 20px rgba(0,0,0,0.15)
Slide Animation: from right
```

### Comparison Card
```
Width: 280px (scrollable horizontal)
Border Left: 4px solid state color
Header: state name, flag, remove button
Metrics: grid 2 columns
Chart: mini sparkline
```

---

## Filter Sidebar

### Filter Group
```
Margin Bottom: 24px
Border Bottom: 1px solid #E5E7EB (except last)
Padding Bottom: 24px
```

### Filter Header
```
Font Size: 14px
Font Weight: 600
Color: #374151
Margin Bottom: 12px
```

### Filter Options
```
Checkbox: 18px, rounded 4px
Radio: 18px, circular
Label: 14px, #374151
Gap: 10px
```

### Active Filters
```
Display: horizontal scroll on mobile
Badge: removable chip style
Clear All: text button
```

---

## Responsive Behavior

### Mobile (<640px)
- Single column layout
- Hamburger menu
- Bottom navigation
- Full-width cards
- Stacked filters (bottom sheet)
- Horizontal scroll for comparison
- Touch-optimized buttons (min 44px)

### Tablet (640-1024px)
- Two column layout where applicable
- Collapsible sidebar
- Touch-friendly interactions
- Optimized table view

### Desktop (>1024px)
- Full sidebar visible
- Multi-column comparison
- Hover interactions
- Keyboard navigation
- Drag-and-drop support

---

## Icons

### Icon Library
Using Lucide React icons

### Common Icons
```
Search: Search
Filter: SlidersHorizontal
Compare: GitCompare
Map: Map
Table: Table
Chart: BarChart3
Close: X
Menu: Menu
Chevron: ChevronDown/ChevronUp
Arrow: ArrowUp/ArrowDown (sort)
Info: Info
Star: Star (favorites)
Share: Share2
```

### Icon Sizes
```
Small: 16px (inline, buttons)
Medium: 20px (navigation)
Large: 24px (standalone)
XLarge: 32px (empty states)
```

---

## Accessibility

### Focus Management
- Visible focus indicators
- Logical tab order
- Skip links for navigation
- Focus trap in modals

### Screen Reader
- Semantic HTML
- ARIA labels
- Live regions for updates
- Alt text for images

### Color Contrast
- Minimum 4.5:1 for normal text
- Minimum 3:1 for large text
- Don't rely on color alone

### Keyboard Navigation
- All interactive elements focusable
- Enter/Space to activate
- Arrow keys for navigation
- Escape to close modals

---

## File Structure

```
/src
  /components
    /ui
      Button.tsx
      Card.tsx
      Input.tsx
      Select.tsx
      Slider.tsx
      Badge.tsx
      Tabs.tsx
      Table.tsx
      Modal.tsx
      Skeleton.tsx
    /layout
      Header.tsx
      Sidebar.tsx
      Footer.tsx
      MobileNav.tsx
    /dashboard
      DashboardLayout.tsx
      CompareCart.tsx
      ComparePanel.tsx
      StateCard.tsx
      FilterGroup.tsx
    /views
      RankingsView.tsx
      MapView.tsx
      ClustersView.tsx
      CorrelationsView.tsx
    /charts
      BarChart.tsx
      LineChart.tsx
      RadarChart.tsx
      Heatmap.tsx
      Sparkline.tsx
  /hooks
    useCompare.ts
    useFilters.ts
    useMediaQuery.ts
    useLocalStorage.ts
  /context
    CompareContext.tsx
    FilterContext.tsx
  /types
    index.ts
  /data
    states.ts
    metrics.ts
  /utils
    formatters.ts
    calculations.ts
  App.tsx
  index.css
```

---

## Implementation Notes

### Performance
- Lazy load tab content
- Virtualize long lists
- Debounce search input
- Memoize expensive calculations

### State Management
- React Context for global state
- useReducer for complex state
- LocalStorage for persistence

### Data Fetching
- React Query for server state
- Optimistic updates
- Error boundaries

### Testing
- Unit tests for utilities
- Component tests with React Testing Library
- E2E tests for critical paths
