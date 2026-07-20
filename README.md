# System Master

AI-powered system design interview coach that overlays on Eraser.io. Practice system design interviews in real-time with continuous AI feedback based on what you're designing on the canvas.

## Features

- 🎯 **Real-time Interview Practice**: Get continuous AI feedback as you design systems on Eraser.io
- 🤖 **Smart AI Interviewer**: Behaves like a real interviewer - asks questions, points out gaps, challenges assumptions
- 📊 **Canvas Observation**: Automatically detects changes to your diagram and provides relevant feedback
- 🏢 **Company-Specific Styles**: Choose interview styles matching Google, Meta, Amazon, Microsoft, Netflix, Uber, or Airbnb
- 📚 **Instructor Mode**: Switch between interviewer mode (realistic evaluation) and instructor mode (teaching/guidance)
- 🔌 **OpenRouter Integration**: Works with any OpenRouter-compatible model (GPT-4, Claude, Gemini, Llama, etc.)
- 💾 **Local Storage**: Your API key and settings are stored securely in browser storage

## Installation

### Build the Extension

```bash
npm install
npm run build
```

### Load in Chrome

1. Open `chrome://extensions` in Chrome
2. Enable **Developer mode** (toggle in top right)
3. Click **Load unpacked**
4. Select the `dist` folder from this project

## Usage

### Starting an Interview

1. Navigate to [Eraser.io](https://eraser.io)
2. Click the System Master extension icon in your toolbar
3. Enter your OpenRouter API key (get one at [openrouter.ai](https://openrouter.ai))
4. Select a target system (Instagram, Uber, YouTube, etc.)
5. Choose your preferred AI model
6. Select interview style and experience level
7. Click "Start Interview"

### During the Interview

- **Draw on Eraser**: Start designing your system architecture on the Eraser canvas
- **Get Feedback**: The AI will observe your design changes and provide feedback
- **Ask Questions**: Use the chat to ask for hints, clarifications, or explanations
- **Check Design**: Click "Check Design" to get immediate feedback on your current architecture
- **Switch Modes**: Toggle between Interviewer and Instructor modes as needed

### Ending the Session

Click "End Session" to receive a comprehensive summary including:
- Strengths in your design
- Key gaps and missing pieces
- Scores across different dimensions
- Personalized learning recommendations

## Configuration

### Model Selection

System Master works with any OpenRouter-compatible model. Recommended models:

- `openai/gpt-4o-mini` - Fast and capable (default)
- `openai/gpt-4o` - Best overall performance
- `anthropic/claude-3.5-sonnet` - Excellent for reasoning
- `anthropic/claude-3-haiku` - Fast and efficient
- `google/gemini-pro-1.5` - Good alternative

### Interview Settings

- **Company Style**: Adjusts focus areas to match different company interview styles
- **Experience Level**: Tailors expectations to junior, mid, senior, or staff level
- **Strictness**: Controls how critical the AI is of your design
- **Temperature**: Adjusts creativity vs. focus in responses

## Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Chrome        │     │   React UI       │     │   OpenRouter    │
│   Extension     │────▶│   Components     │────▶│   API           │
│                 │     │                  │     │                 │
│ - Content Script│     │ - SettingsPanel  │     │ - Chat API      │
│ - Background SW │     │ - ChatPanel      │     │ - Streaming     │
│ - Popup         │     │                  │     │                 │
└─────────────────┘     └──────────────────┘     └─────────────────┘
        │                        │
        ▼                        ▼
┌─────────────────┐     ┌──────────────────┐
│   Eraser.io     │     │   Services       │
│   Canvas        │◀────│ - Diagram Extract│
│                 │     │ - Prompt Builder │
│ - Nodes         │     │ - Interview Coord│
│ - Edges         │     │ - Storage        │
└─────────────────┘     └──────────────────┘
```

## Project Structure

```
src/
├── types/              # TypeScript type definitions
├── components/         # React UI components
│   ├── SettingsPanel   # Interview setup form
│   └── ChatPanel       # Chat interface during session
├── services/           # Core business logic
│   ├── openrouter.ts   # OpenRouter API client
│   ├── diagram-extractor.ts  # Canvas state extraction
│   ├── prompt-builder.ts     # AI prompt generation
│   ├── interview-coordinator.ts  # Session management
│   └── storage.ts      # Browser storage utilities
├── content/            # Content script for Eraser integration
├── background.ts       # Service worker
├── App.tsx            # Main application component
└── main.tsx           # Entry point
```

## Development

```bash
# Install dependencies
npm install

# Run development server (for UI testing)
npm run dev

# Build for production
npm run build

# Lint code
npm run lint
```

## Privacy & Security

- **API Key Storage**: Your OpenRouter API key is stored locally in browser storage
- **No Server Required**: All processing happens in your browser
- **No Data Collection**: The extension does not collect or transmit your diagrams
- **Secure Communication**: All API calls use HTTPS

## Troubleshooting

### Extension not detecting Eraser.io

Make sure you're on `eraser.io` or `eraser.app`. The extension only activates on these domains.

### API errors

- Verify your API key is correct
- Check that you have credits available on OpenRouter
- Try a different model if the current one is unavailable

### Canvas not being analyzed

- Ensure the diagram has visible elements
- Some Eraser canvas structures may not be fully extractable yet
- Try clicking "Check Design" to force analysis

## Roadmap

- [ ] Support for additional diagram tools (Lucidchart, Miro, Excalidraw)
- [ ] Session history and replay
- [ ] Collaborative interview practice
- [ ] Advanced diagram understanding with vision models
- [ ] Custom rubrics and evaluation criteria
- [ ] Progress tracking across sessions

## License

MIT

---

Built with React + Vite + TypeScript
