import React, { useState, useEffect } from "react";
import { apiRequest, setToken } from "../api";

export default function AuthModal({ open, initialTab = "login", onClose, onSuccess, onToast }) {
  const [tab, setTab] = useState(initialTab);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resetStep, setResetStep] = useState(false);
  const [resetToken, setResetToken] = useState("");

  const [name, setName] = useState("");
  const [college, setCollege] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    setTab(initialTab);
    setResetStep(false);
    setResetToken("");
  }, [initialTab, open]);

  if (!open) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);

    try {
      if (resetStep) {
        if (!resetToken) {
          const res = await apiRequest("/auth/reset-password", {
            method: "POST",
            body: { email: email.trim() },
          });
          if (res.resetToken) {
            setResetToken(res.resetToken);
            setTokenInput(res.resetToken);
          }
          onToast(res.message || "Reset token prepared");
        } else {
          const res = await apiRequest("/auth/reset-password", {
            method: "POST",
            body: { token: tokenInput.trim(), newPassword },
          });
          onToast(res.message || "Password reset");
          setResetStep(false);
          setResetToken("");
          setNewPassword("");
          setTab("login");
        }
        setSubmitting(false);
        return;
      }

      if (tab === "signup") {
        const res = await apiRequest("/auth/signup", {
          method: "POST",
          body: {
            full_name: name.trim(),
            college_name: college.trim(),
            email: email.trim(),
            password,
          },
        });
        setToken(res.token);
        await onSuccess(res.user);
        onClose();
        onToast("Account created");
      } else {
        const res = await apiRequest("/auth/login", {
          method: "POST",
          body: { email: email.trim(), password },
        });
        setToken(res.token);
        await onSuccess(res.user);
        onClose();
      }
    } catch (err) {
      onToast(err.message || "Authentication failed", true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="authTitle">
        <div className="modal-head">
          <div>
            <p className="eyebrow">Kosh account</p>
            <h2 id="authTitle">{resetStep ? "Reset password" : tab === "signup" ? "Create account" : "Welcome back"}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        {!resetStep && (
          <div className="segmented">
            <button
              type="button"
              className={tab === "login" ? "active" : ""}
              onClick={() => setTab("login")}
            >
              Log in
            </button>
            <button
              type="button"
              className={tab === "signup" ? "active" : ""}
              onClick={() => setTab("signup")}
            >
              Sign up
            </button>
          </div>
        )}

        <form className="form-grid" onSubmit={handleSubmit}>
          {resetStep ? (
            <>
              <div className="field full">
                <label>Email</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              {resetToken && (
                <>
                  <div className="field full">
                    <label>Reset token</label>
                    <input value={tokenInput} onChange={(e) => setTokenInput(e.target.value)} required />
                  </div>
                  <div className="field full">
                    <label>New password</label>
                    <input
                      type="password"
                      minLength={8}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                    />
                  </div>
                </>
              )}
              <button className="button full" type="submit" disabled={submitting}>
                {submitting ? "Please wait..." : resetToken ? "Set new password" : "Generate reset token"}
              </button>
              <button
                className="button secondary full"
                type="button"
                onClick={() => {
                  setResetStep(false);
                  setResetToken("");
                }}
              >
                Back to login
              </button>
            </>
          ) : (
            <>
              {tab === "signup" && (
                <>
                  <div className="field full">
                    <label>Full name</label>
                    <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
                  </div>
                  <div className="field full">
                    <label>College</label>
                    <input
                      value={college}
                      onChange={(e) => setCollege(e.target.value)}
                      autoComplete="organization"
                    />
                  </div>
                </>
              )}
              <div className="field full">
                <label>Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
              <div className="field full">
                <label>Password</label>
                <div className="password-field">
                  <input
                    type={showPassword ? "text" : "password"}
                    minLength={tab === "signup" ? 8 : undefined}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete={tab === "signup" ? "new-password" : "current-password"}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>
              <button className="button full" type="submit" disabled={submitting}>
                {submitting
                  ? tab === "signup"
                    ? "Creating account..."
                    : "Logging in..."
                  : tab === "signup"
                  ? "Create account"
                  : "Log in"}
              </button>
              <button
                className="button secondary full"
                type="button"
                onClick={() => setResetStep(true)}
              >
                Reset password
              </button>
            </>
          )}
        </form>
      </section>
    </div>
  );
}
