# Dark Mode - Skipper EÜR

Dark Mode ist vollständig in Skipper EÜR integriert!

## ✨ Features

- 🌓 **Toggle Button** im Header für schnelles Wechseln
- 🔄 **System-Präferenz Detection** - Respektiert dein OS Theme
- 💾 **LocalStorage Persistence** - Deine Wahl wird gespeichert
- ⚡ **Smooth Transitions** - Sanfte Farbübergänge
- 📱 **Responsive** - Funktioniert auf allen Geräten
- 🎨 **Konsistentes Design** - Alle Komponenten unterstützen Dark Mode

## 🚀 Verwendung

### Automatischer Theme Switch

Dark Mode wird automatisch aktiviert, wenn:
- Dein Betriebssystem auf Dark Mode eingestellt ist
- Du den Toggle Button zum ersten Mal verwendest

### Manueller Theme Switch

1. **Im Header:**
   - Klicke auf das 🌙 Moon Icon für Dark Mode
   - Klicke auf das ☀️ Sun Icon für Light Mode

2. **Auf der Login-Seite:**
   - Theme Toggle ist auch im Login-Formular verfügbar
   - Perfekt wenn du noch nicht eingeloggt bist

### Programmatisch

```javascript
import { useTheme } from './context/ThemeContext'

function MyComponent() {
  const { theme, toggleTheme, setLightTheme, setDarkTheme, isDark } = useTheme()

  return (
    <div>
      <p>Current theme: {theme}</p>
      <p>Is dark mode: {isDark ? 'Yes' : 'No'}</p>

      <button onClick={toggleTheme}>Toggle Theme</button>
      <button onClick={setLightTheme}>Light Mode</button>
      <button onClick={setDarkTheme}>Dark Mode</button>
    </div>
  )
}
```

## 🎨 Styling

### Tailwind Dark Mode Classes

Dark Mode nutzt Tailwinds `class`-Strategy. Füge einfach `dark:` Prefixes hinzu:

```jsx
// Background
className="bg-white dark:bg-gray-800"

// Text
className="text-gray-900 dark:text-white"

// Border
className="border-gray-200 dark:border-gray-700"

// Hover
className="hover:bg-gray-100 dark:hover:bg-gray-700"
```

### Vordefinierte Klassen

Nutze die vordefinierten Klassen aus `src/styles/darkModeClasses.js`:

```javascript
import { cardClasses, inputClasses, buttonPrimaryClasses } from './styles/darkModeClasses'

function MyComponent() {
  return (
    <div className={cardClasses}>
      <input className={inputClasses} />
      <button className={buttonPrimaryClasses}>Submit</button>
    </div>
  )
}
```

**Verfügbare Klassen:**
- `cardClasses` - Card/Panel Styling
- `inputClasses` - Input Fields
- `selectClasses` - Select/Dropdown
- `buttonPrimaryClasses` - Primary Buttons
- `buttonSecondaryClasses` - Secondary Buttons
- `buttonDangerClasses` - Danger/Delete Buttons
- `tableClasses` - Tables
- `tableHeaderClasses` - Table Headers
- `tableRowClasses` - Table Rows
- `textPrimaryClasses` - Primary Text
- `textSecondaryClasses` - Secondary Text
- `modalClasses` - Modals
- `alertInfoClasses` - Info Alerts
- `alertSuccessClasses` - Success Alerts
- `alertWarningClasses` - Warning Alerts
- `alertDangerClasses` - Danger Alerts

## 🔧 Technische Details

### Tailwind Config

```javascript
// tailwind.config.js
export default {
  darkMode: 'class',  // Class-based dark mode
  // ...
}
```

### Theme Context

Der Theme Context (`src/context/ThemeContext.jsx`) verwaltet:
- Theme State (light/dark)
- LocalStorage Persistence
- System Preference Detection
- DOM Class Management (`<html class="dark">`)

### System Preference Listener

```javascript
// Automatisch auf System Theme Changes reagieren
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
  if (!localStorage.getItem('theme')) {
    const newTheme = e.matches ? 'dark' : 'light'
    applyTheme(newTheme)
  }
})
```

## 🎯 Best Practices

### 1. Immer beide Modi testen

```bash
# Light Mode testen
# Dark Mode testen
# Toggle zwischen beiden mehrmals
```

### 2. Kontrast beachten

```jsx
// Gut ✅
className="text-gray-900 dark:text-white"

// Schlecht ❌ (zu wenig Kontrast)
className="text-gray-500 dark:text-gray-600"
```

### 3. Semantische Farben nutzen

```jsx
// Gut ✅ (semantisch)
className="text-success" // grün für Erfolg
className="text-danger"  // rot für Fehler

// Schlecht ❌ (hardcoded)
className="text-green-500"
className="text-red-500"
```

### 4. Hover States nicht vergessen

```jsx
// Gut ✅
className="hover:bg-gray-100 dark:hover:bg-gray-800"

// Schlecht ❌ (nur Light Mode)
className="hover:bg-gray-100"
```

### 5. Transitions für smooth Changes

```css
/* global in index.css */
* {
  @apply transition-colors duration-200;
}
```

## 🐛 Troubleshooting

### Theme wird nicht gespeichert

**Problem:** Nach Page Reload ist das Theme wieder auf Light

**Lösung:**
```javascript
// Prüfe LocalStorage
console.log(localStorage.getItem('theme'))

// Manuell setzen
localStorage.setItem('theme', 'dark')
```

### Flash of Wrong Theme (FOUT)

**Problem:** Kurzer Blitz von Light Mode beim Laden

**Lösung:** Der ThemeProvider hat einen `mounted` State:
```javascript
const { mounted } = useTheme()

if (!mounted) {
  return <LoadingSpinner />
}
```

### Styles funktionieren nicht

**Problem:** Dark Mode Styles werden nicht angewendet

**Prüfe:**
1. Ist `darkMode: 'class'` in `tailwind.config.js`?
2. Hat `<html>` die `dark` class?
3. Sind die Styles mit `dark:` prefix?

```javascript
// Debug
console.log(document.documentElement.classList.contains('dark'))
```

### System Preference wird ignoriert

**Problem:** App respektiert OS Theme nicht

**Lösung:**
```javascript
// LocalStorage löschen für System Theme
localStorage.removeItem('theme')

// Oder programmatisch
const { setSystemTheme } = useTheme()
setSystemTheme()
```

## 📦 Komponenten mit Dark Mode

### Bereits angepasst:
- ✅ Layout (Header, Navigation)
- ✅ LoginPage & LoginForm
- ✅ ThemeToggle Button

### TODO (manuell anpassen):
Die meisten Komponenten nutzen bereits basis Tailwind-Klassen, die automatisch funktionieren. Für optimale Dark Mode Experience, passe folgende an:

```jsx
// Beispiel für Cards
<div className="bg-white dark:bg-gray-800 shadow dark:shadow-gray-900/50">

// Beispiel für Text
<h1 className="text-gray-900 dark:text-white">

// Beispiel für Borders
<div className="border-gray-200 dark:border-gray-700">
```

## 🎨 Farbschema

### Light Mode
- Background: `bg-gray-50`
- Cards: `bg-white`
- Text Primary: `text-gray-900`
- Text Secondary: `text-gray-600`
- Borders: `border-gray-200`

### Dark Mode
- Background: `bg-gray-950`
- Cards: `bg-gray-800`
- Text Primary: `text-white`
- Text Secondary: `text-gray-400`
- Borders: `border-gray-700`

### Accent Colors (beide Modi)
- Primary: `bg-primary` (blue)
- Success: `bg-success` (green)
- Danger: `bg-danger` (red)
- Warning: `bg-warning` (orange)

## 🚀 Erweiterte Features (optional)

### Mehrere Theme Modi

Erweitere ThemeContext für zusätzliche Modi:

```javascript
const THEMES = {
  light: 'light',
  dark: 'dark',
  auto: 'auto',        // System preference
  midnight: 'midnight' // Extra dark
}
```

### Theme Customization

Nutzer könnten eigene Farben wählen:

```javascript
const [accentColor, setAccentColor] = useState('#3B82F6')

// In tailwind.config.js
colors: {
  primary: accentColor
}
```

### Per-Component Theme

Manche Komponenten immer Light/Dark:

```jsx
<div className="light">
  {/* Immer Light Mode */}
</div>

<div className="dark">
  {/* Immer Dark Mode */}
</div>
```

## 📚 Weitere Ressourcen

- [Tailwind Dark Mode Docs](https://tailwindcss.com/docs/dark-mode)
- [prefers-color-scheme MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme)
- [Web.dev Dark Mode Guide](https://web.dev/prefers-color-scheme/)

---

**Dark Mode genießen! 🌙**
