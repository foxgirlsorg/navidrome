import React from 'react'
import { Button, Typography } from '@material-ui/core'

// Keeps a crashing page from taking the whole shell (and the player) down.
class ErrorBoundary extends React.Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div style={{ padding: 24 }}>
        <Typography variant="h6" gutterBottom>
          Something went wrong
        </Typography>
        <Typography color="textSecondary" paragraph>
          {String(this.state.error?.message || this.state.error)}
        </Typography>
        <Button
          variant="contained"
          color="primary"
          onClick={() => window.location.reload()}
        >
          Reload
        </Button>
      </div>
    )
  }
}

export default ErrorBoundary
