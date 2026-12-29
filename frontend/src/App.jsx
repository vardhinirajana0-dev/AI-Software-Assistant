
import { useState } from "react";
import "./App.css";

const tools = [
  { id: "generator", name: "Code Generator", icon: "✨", description: "Create code from your ideas", endpoint: "code-generator" },
  { id: "bug", name: "Bug Detector", icon: "🐞", description: "Find errors and inspect your code", endpoint: "bug-detector" },
  { id: "explainer", name: "Code Explainer", icon: "📖", description: "Understand code step by step", endpoint: "code-explainer" },
  { id: "optimizer", name: "Code Optimizer", icon: "⚡", description: "Improve code readability and performance", endpoint: "code-optimizer" },
  { id: "tester", name: "Test Case Generator", icon: "🧪", description: "Create test cases for your program", endpoint: "test-case-generator" },
  { id: "reviewer", name: "Code Reviewer", icon: "🔍", description: "Review code quality and practices", endpoint: "code-reviewer" }
];

function App() {
  const [activeTool, setActiveTool] = useState("dashboard");
  const [code, setCode] = useState("");
  const [prompt, setPrompt] = useState("");
  const [language, setLanguage] = useState("Python");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [flipping, setFlipping] = useState(false);

  const currentTool = tools.find((tool) => tool.id === activeTool);

  function changePage(id) {
    if (id === activeTool || flipping || loading) return;

    setFlipping(true);

    window.setTimeout(() => {
      setActiveTool(id);
      setCode("");
      setPrompt("");
      setResult("");
      setFlipping(false);
    }, 550);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setResult("");

    try {
      const payload = {
        code,
        prompt,
        language
      };

      const response = await fetch(
        `http://127.0.0.1:5000/api/${currentTool.endpoint}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(payload)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || data.message || "Request failed."
        );
      }

      const output =
        data.result ??
        data.output ??
        data.response ??
        data.generated_code ??
        data.explanation ??
        data.review ??
        data.message ??
        JSON.stringify(data, null, 2);

      setResult(
        typeof output === "string"
          ? output
          : JSON.stringify(output, null, 2)
      );
    } catch (error) {
      setResult(
        `Unable to get a response.\n\n${error.message}\n\nCheck whether the Flask backend is running at http://127.0.0.1:5000.`
      );
    } finally {
      setLoading(false);
    }
  }

  function renderDashboard() {
    return (
      <div className="dashboard-page">
        <section className="dashboard-hero">
          <div className="hero-content">
            <span className="eyebrow">✦ YOUR INTELLIGENT CODING SPACE</span>
            <h1>Welcome to <span>DevGarden AI</span></h1>
            <p>
              Your smart development assistant. Generate, debug,
              understand and improve code in one place.
            </p>
            <button
              className="hero-button"
              onClick={() => changePage("generator")}
            >
              Explore AI Tools <span>→</span>
            </button>
          </div>

          <div className="hero-visual">
            <div className="hero-glow"></div>
            <div className="hero-orbit orbit-a"></div>
            <div className="hero-orbit orbit-b"></div>
            <div className="hero-center">✦</div>
            <span className="floating-icon float-one">{"</>"}</span>
            <span className="floating-icon float-two">⚡</span>
            <span className="floating-icon float-three">✧</span>
          </div>
        </section>

        <section className="dashboard-heading">
          <div>
            <span className="section-kicker">YOUR WORKSPACE</span>
            <h2>Explore AI Development Tools</h2>
            <p>Choose a tool to start working on your code.</p>
          </div>
          <div className="tool-count">
            <strong>06</strong>
            <span>AI TOOLS</span>
          </div>
        </section>

        <section className="dashboard-grid">
          {tools.map((tool, index) => (
            <button
              key={tool.id}
              className={`dashboard-card card-${tool.id}`}
              onClick={() => changePage(tool.id)}
            >
              <div className="dashboard-card-top">
                <span className="dashboard-icon">{tool.icon}</span>
                <span className="card-number">0{index + 1}</span>
              </div>
              <h3>{tool.name}</h3>
              <p>{tool.description}</p>
              <div className="card-link">
                Open Tool <span>↗</span>
              </div>
            </button>
          ))}
        </section>

        <section className="dashboard-bottom">
          <div className="bottom-symbol">✧</div>
          <div>
            <h3>Build smarter. Code better.</h3>
            <p>
              Use AI-powered assistance throughout your development workflow.
            </p>
          </div>
        </section>
      </div>
    );
  }

  function renderInput() {
    const isGenerator = activeTool === "generator";

    const headings = {
      generator: ["Describe your idea", "Tell AI what code you want to create."],
      bug: ["Code inspection area", "Paste your code for bug detection."],
      explainer: ["Your source code", "Understand your program step by step."],
      optimizer: ["Original code", "Paste the code you want to optimize."],
      tester: ["Program under test", "Enter the code to generate test cases."],
      reviewer: ["Code review workspace", "Submit your code for quality analysis."]
    };

    const placeholders = {
      bug: "Paste your code here to find possible errors...",
      explainer: "Paste the code you want explained...",
      optimizer: "Paste your original code here...",
      tester: "Paste your function or program here...",
      reviewer: "Paste your code for review..."
    };

    return (
      <section className={`input-panel input-${activeTool}`}>
        <div className="panel-heading">
          <span className="panel-icon">
            {isGenerator ? "✍️" : currentTool.icon}
          </span>
          <div>
            <h2>{headings[activeTool][0]}</h2>
            <p>{headings[activeTool][1]}</p>
          </div>
        </div>

        {isGenerator ? (
          <>
            <label className="field-label" htmlFor="idea">
              Your coding requirement
            </label>
            <textarea
              id="idea"
              className="prompt-textarea"
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="Example: Create a Python program to check whether a number is prime..."
              required
            />

            <div className="field-row">
              <label className="field-label" htmlFor="language">
                Programming language
              </label>
              <select
                id="language"
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
              >
                <option>Python</option>
                <option>Java</option>
                <option>JavaScript</option>
                <option>C</option>
                <option>C++</option>
                <option>HTML</option>
                <option>CSS</option>
              </select>
            </div>
          </>
        ) : (
          <>
            <label className="field-label" htmlFor="source-code">
              Source code
            </label>
            <textarea
              id="source-code"
              className="code-textarea"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder={placeholders[activeTool]}
              required
              spellCheck="false"
            />
            <div className="helper-text">
              Supported language: Python and other code formats accepted by your backend.
            </div>
          </>
        )}
      </section>
    );
  }

  function renderResult() {
    const resultTitles = {
      generator: ["Generated Code", "Your AI-generated code appears here."],
      bug: ["Bug Analysis Report", "Detected issues and suggestions."],
      explainer: ["Code Explanation", "Understand your code in simple language."],
      optimizer: ["Optimized Code", "Your improved code appears here."],
      tester: ["Generated Test Cases", "Review the suggested test scenarios."],
      reviewer: ["Code Review Report", "Feedback and recommendations."]
    };

    return (
      <section className={`result-panel result-${activeTool}`}>
        <div className="result-heading">
          <span className="result-icon">
            {activeTool === "bug" ? "🛡️" :
              activeTool === "optimizer" ? "🚀" :
              activeTool === "tester" ? "🧪" :
              activeTool === "reviewer" ? "🏆" :
              activeTool === "explainer" ? "💡" : "💻"}
          </span>
          <div>
            <h2>{resultTitles[activeTool][0]}</h2>
            <p>{resultTitles[activeTool][1]}</p>
          </div>
        </div>

        <pre className={result ? "has-result" : ""}>
          {result || "Your AI result will appear here after processing."}
        </pre>

        {result && (
          <button
            type="button"
            className="copy-button"
            onClick={() => navigator.clipboard.writeText(result)}
          >
            Copy Result
          </button>
        )}
      </section>
    );
  }

  function renderToolPage() {
    const isVertical = activeTool === "bug" || activeTool === "tester" || activeTool === "reviewer";

    return (
      <div className={`tool-page page-${activeTool}`}>
        <section className="tool-hero">
          <div>
            <span className="eyebrow">✦ DEV GARDEN AI WORKSPACE</span>
            <h1>{currentTool.name}</h1>
            <p>{currentTool.description}. Make your development workflow smarter.</p>
          </div>
          <div className="tool-hero-icon">{currentTool.icon}</div>
        </section>

        <form
          onSubmit={handleSubmit}
          className={`workspace-layout layout-${activeTool} ${isVertical ? "vertical-layout" : ""}`}
        >
          {renderInput()}

          <button
            type="submit"
            className="run-button"
            disabled={
              loading ||
              (activeTool === "generator" ? !prompt.trim() : !code.trim())
            }
          >
            {loading ? (
              <>
                <span className="spinner"></span>
                Processing...
              </>
            ) : (
              <>
                {activeTool === "generator" ? "✦ Generate Code" :
                  activeTool === "bug" ? "🔎 Scan for Bugs" :
                  activeTool === "explainer" ? "📖 Explain Code" :
                  activeTool === "optimizer" ? "⚡ Optimize Code" :
                  activeTool === "tester" ? "🧪 Generate Test Cases" :
                  "✓ Review My Code"}
                <span>→</span>
              </>
            )}
          </button>

          {renderResult()}
        </form>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">✦</div>
          <div>
            <h2>DevGarden AI</h2>
            <span>Smart Coding Studio</span>
          </div>
        </div>

        <div className="sidebar-label">MAIN MENU</div>

        <nav className="tool-navigation">
          <button
            className={`nav-item ${activeTool === "dashboard" ? "active" : ""}`}
            onClick={() => changePage("dashboard")}
            disabled={flipping || loading}
          >
            <span className="nav-icon">⌂</span>
            <span>Dashboard</span>
            {activeTool === "dashboard" && <span className="active-dot" />}
          </button>
        </nav>

        <div className="sidebar-label tools-label">AI DEVELOPMENT TOOLS</div>

        <nav className="tool-navigation">
          {tools.map((tool) => (
            <button
              key={tool.id}
              className={`nav-item ${activeTool === tool.id ? "active" : ""}`}
              onClick={() => changePage(tool.id)}
              disabled={flipping || loading}
            >
              <span className="nav-icon">{tool.icon}</span>
              <span>{tool.name}</span>
              {activeTool === tool.id && <span className="active-dot" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="online-indicator">
            <span></span> AI Workspace Ready
          </div>
          <p>Build • Debug • Improve</p>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <span className="breadcrumb">Workspace</span>
            <span className="breadcrumb-separator">/</span>
            <strong>
              {activeTool === "dashboard" ? "Dashboard" : currentTool.name}
            </strong>
          </div>
          <div className="topbar-status">
            <span></span> AI ASSISTANT
          </div>
        </header>

        <div className={`page-content ${activeTool === "dashboard" ? "dashboard-content" : ""} ${flipping ? "page-exit" : "page-enter"}`}>
          {activeTool === "dashboard" ? renderDashboard() : renderToolPage()}

          <footer className="page-footer">
            <span>✦ DevGarden AI</span>
            <span>Intelligent tools for better code</span>
          </footer>
        </div>

        {flipping && (
          <div className="book-transition" aria-hidden="true">
            <div className="book-sheet">
              <div className="sheet-front">
                <span>✦</span>
                <p>DevGarden AI</p>
              </div>
              <div className="sheet-back">
                <span>✧</span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
