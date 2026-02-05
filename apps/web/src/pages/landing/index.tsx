import { useLocation } from "wouter-preact";
import { Button } from "../../components/ui/button";

export function LandingPage() {
  const [, setLocation] = useLocation();

  return (
    <div class="landing">
      <nav class="landing-nav">
        <div class="nav-brand">Kickstart</div>
        <Button variant="ghost" onClick={() => setLocation("/login")}>
          Admin Login
        </Button>
      </nav>

      <section class="hero">
        <h1>Your App Name Here</h1>
        <p class="hero-subtitle">
          This is the landing page of your Kickstart template.
          Replace this content with your actual product info.
        </p>
        <div class="hero-actions">
          <Button size="lg" onClick={() => setLocation("/login")}>
            Get Started
          </Button>
        </div>
      </section>

      <section class="features">
        <div class="feature-grid">
          <div class="feature-card">
            <h3>API Ready</h3>
            <p>Hono backend with JWT auth, admin routes, and Prisma ORM out of the box.</p>
          </div>
          <div class="feature-card">
            <h3>Background Jobs</h3>
            <p>BullMQ workers with Redis for reliable background processing and retries.</p>
          </div>
          <div class="feature-card">
            <h3>Admin Panel</h3>
            <p>Pre-built admin dashboard with user management and example CRUD pages.</p>
          </div>
          <div class="feature-card">
            <h3>Docker Ready</h3>
            <p>One command to run everything. MySQL, Redis, API, and frontend in containers.</p>
          </div>
        </div>
      </section>

      <footer class="landing-footer">
        <p>Built with Kickstart Template</p>
      </footer>
    </div>
  );
}
