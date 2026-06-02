import { Component } from "react";

const STYLES = {
  container: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "60vh",
    padding: "48px 24px",
    textAlign: "center",
  },
  card: {
    maxWidth: "480px",
    padding: "32px",
    borderRadius: "16px",
    background: "#fff",
    boxShadow: "0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06)",
  },
  code: {
    fontSize: "12px",
    color: "#94a3b8",
    marginTop: "16px",
    padding: "8px 12px",
    background: "#f8fafc",
    borderRadius: "8px",
    border: "1px solid #e2e8f0",
    textAlign: "left",
    whiteSpace: "pre-wrap",
    wordBreak: "break-all",
    maxHeight: "200px",
    overflow: "auto",
  },
};

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("ErrorBoundary caught:", error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;

    if (this.props.fallback) return this.props.fallback;

    return (
      <div style={STYLES.container}>
        <div style={STYLES.card}>
          <svg
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#e11d48"
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <h2
            style={{
              margin: "16px 0 8px",
              fontSize: "18px",
              fontWeight: 700,
              color: "#0f172a",
            }}
          >
            Something went wrong
          </h2>
          <p style={{ margin: 0, fontSize: "14px", color: "#64748b" }}>
            {this.props.message || "An unexpected error occurred. Try refreshing the page."}
          </p>
          <div style={{ marginTop: "20px", display: "flex", gap: "8px", justifyContent: "center" }}>
            <button
              onClick={() => window.location.reload()}
              style={{
                padding: "8px 20px",
                borderRadius: "8px",
                border: "none",
                background: "#0f172a",
                color: "#fff",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Refresh page
            </button>
            <button
              onClick={() => this.setState({ error: null })}
              style={{
                padding: "8px 20px",
                borderRadius: "8px",
                border: "1px solid #e2e8f0",
                background: "#fff",
                color: "#0f172a",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Try again
            </button>
          </div>
          {this.props.showDetails && (
            <div style={STYLES.code}>
              {this.state.error?.message || "Unknown error"}
              {"\n"}
              {this.state.error?.stack?.split("\n").slice(0, 6).join("\n") || ""}
            </div>
          )}
        </div>
      </div>
    );
  }
}
