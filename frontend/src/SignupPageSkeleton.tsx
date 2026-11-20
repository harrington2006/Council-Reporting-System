import { useState } from "react";
import { ArrowRight, Eye, EyeOff, ShieldCheck, Sparkles, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import "./SignupPageVisuals.css";

/** Task #26138 — Create the signup page skeleton. */
export default function SignupPageSkeleton() {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <main className="signup-page">
      <div className="signup-layout">
        <aside className="signup-intro">
          <div className="signup-decoration signup-decoration-top" aria-hidden="true" />
          <div className="signup-decoration signup-decoration-bottom" aria-hidden="true" />

          <div className="signup-intro-top">
            <div className="signup-brand">
              <span className="signup-brand-icon"><Sparkles aria-hidden="true" /></span>
              <span>YOUR SPACE</span>
            </div>
            <div className="signup-intro-copy">
              <p className="signup-eyebrow">A FRESH START</p>
              <h1>Make room for your next big idea.</h1>
              <p className="signup-intro-description">
                Bring your plans together, find your rhythm, and make progress with the people around you.
              </p>
            </div>
          </div>

          <div className="signup-intro-bottom">
            <div className="signup-promo-card">
              <span className="signup-promo-icon"><UsersRound aria-hidden="true" /></span>
              <div className="signup-promo-copy">
                <p>A space to grow together</p>
                <span>Your next chapter starts here</span>
              </div>
              <ShieldCheck className="signup-promo-shield" aria-hidden="true" />
              <div className="signup-progress" aria-hidden="true"><span /></div>
              <div className="signup-progress-labels" aria-hidden="true">
                <span>Ideas</span><span>Momentum</span><span>What's next</span>
              </div>
            </div>
            <p className="signup-caption">A thoughtful place to get things moving.</p>
          </div>
        </aside>

        <section className="signup-form-panel" aria-labelledby="signup-title">
          <div className="signup-form-content">
            <div className="signup-mobile-brand">
              <span className="signup-brand-icon"><Sparkles aria-hidden="true" /></span>
              <span>YOUR SPACE</span>
            </div>

            <header className="signup-heading">
              <p className="signup-heading-eyebrow">Start here</p>
              <h2 id="signup-title">Create your account</h2>
              <p>Sign up to get started. It only takes a minute.</p>
            </header>

            <form className="signup-form" onSubmit={(event) => event.preventDefault()}>
              <div className="signup-name-row">
                <div className="signup-field">
                  <Label htmlFor="first-name" className="signup-label">First name</Label>
                  <Input id="first-name" name="firstName" autoComplete="given-name" placeholder="Alex" required className="signup-input" />
                </div>
                <div className="signup-field">
                  <Label htmlFor="last-name" className="signup-label">Last name</Label>
                  <Input id="last-name" name="lastName" autoComplete="family-name" placeholder="Morgan" required className="signup-input" />
                </div>
              </div>

              <div className="signup-field">
                <Label htmlFor="email" className="signup-label">Email address</Label>
                <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required className="signup-input" />
              </div>

              <div className="signup-field">
                <Label htmlFor="password" className="signup-label">Password</Label>
                <div className="signup-password-wrap">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    minLength={8}
                    required
                    className="signup-input signup-password-input"
                  />
                  <button
                    className="signup-password-toggle"
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                  </button>
                </div>
                <p className="signup-hint">Use 8 or more characters.</p>
              </div>

              <div className="signup-terms-row">
                <Checkbox id="terms" name="terms" required className="signup-terms-checkbox" />
                <Label htmlFor="terms" className="signup-terms-label">
                  I agree to the <a href="#terms">Terms of Service</a> and <a href="#privacy">Privacy Policy</a>.
                </Label>
              </div>

              <Button type="submit" className="signup-submit">
                Create account <ArrowRight aria-hidden="true" />
              </Button>
            </form>

            <p className="signup-login-prompt">
              Already have an account? <a href="#sign-in">Log in</a>
            </p>
            <p className="signup-security-note">
              <ShieldCheck aria-hidden="true" />
              <span>Your information is kept private and secure.</span>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
