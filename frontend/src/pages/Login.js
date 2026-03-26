/* ═══════════════════════════════════════════════════════
   Login.js — Interactive SVG Character Login Page
   Characters react to mouse, form focus, and login result.
   ALL backend logic preserved exactly from original.
   ═══════════════════════════════════════════════════════ */
import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import HolographicButton from "../components/HolographicButton";
import "./Login.css";

/* ── CSRF Cookie Reader (unchanged) ── */
function getCookie(name) {
  let cookieValue = null;
  if (document.cookie && document.cookie !== "") {
    const cookies = document.cookie.split(";");
    for (let cookie of cookies) {
      cookie = cookie.trim();
      if (cookie.startsWith(name + "=")) {
        cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
        break;
      }
    }
  }
  return cookieValue;
}

/* ── SVG Characters Component ── */
function CharactersSVG() {
  return (
    <svg className="characters-svg" viewBox="0 0 450 400" overflow="visible">
      {/* Character 1 — Blue (tall pill, left) */}
      <g className="char-purple">
        <g className="char-body">
          <rect x="55" y="55" width="110" height="300" rx="40" fill="var(--c-purple)" />
          <g className="char-face">
            {/* Default face */}
            <g className="face-default">
              <g className="sclera">
                <circle cx="85" cy="120" r="12" fill="#fff" />
                <circle cx="135" cy="120" r="12" fill="#fff" />
              </g>
              <g className="eye-tracker">
                <circle className="pupil" cx="85" cy="120" r="5" fill="#111" />
                <circle className="pupil" cx="135" cy="120" r="5" fill="#111" />
              </g>
              <path d="M 85 160 Q 110 180 135 160" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
            </g>
            {/* Hidden face (password hidden) */}
            <g className="face-hidden">
              <line x1="73" y1="120" x2="97" y2="120" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
              <line x1="123" y1="120" x2="147" y2="120" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
              <path d="M 90 158 Q 110 158 130 158" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
            </g>
            {/* Visible face (password visible) */}
            <g className="face-visible">
              <circle cx="85" cy="120" r="14" fill="#fff" />
              <circle cx="135" cy="120" r="14" fill="#fff" />
              <g className="eye-tracker">
                <circle className="pupil" cx="85" cy="120" r="6" fill="#111" />
                <circle className="pupil" cx="135" cy="120" r="6" fill="#111" />
              </g>
              <ellipse cx="110" cy="165" rx="8" ry="10" fill="#fff" opacity="0.8" />
            </g>
            {/* Happy face (login success) */}
            <g className="face-happy">
              <path d="M 73 118 Q 85 108 97 118" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
              <path d="M 123 118 Q 135 108 147 118" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
              <path d="M 85 155 Q 110 185 135 155" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" />
            </g>
          </g>
        </g>
      </g>

      {/* Character 2 — Dark (medium pill, center) */}
      <g className="char-black">
        <g className="char-body">
          <clipPath id="clipBlack"><rect x="188" y="150" width="88" height="250" /></clipPath>
          <rect x="188" y="150" width="88" height="205" rx="44" fill="var(--c-black)" clipPath="url(#clipBlack)" />
          <g className="char-face">
            <g className="face-default">
              <g className="sclera">
                <circle cx="214" cy="200" r="10" fill="#fff" />
                <circle cx="250" cy="200" r="10" fill="#fff" />
              </g>
              <g className="eye-tracker">
                <circle className="pupil" cx="214" cy="200" r="4.5" fill="#111" />
                <circle className="pupil" cx="250" cy="200" r="4.5" fill="#111" />
              </g>
              <path d="M 216 230 Q 232 245 248 230" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            <g className="face-hidden">
              <line x1="204" y1="200" x2="224" y2="200" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="240" y1="200" x2="260" y2="200" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M 218 228 Q 232 228 246 228" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            <g className="face-visible">
              <circle cx="214" cy="200" r="12" fill="#fff" />
              <circle cx="250" cy="200" r="12" fill="#fff" />
              <g className="eye-tracker">
                <circle className="pupil" cx="214" cy="200" r="5" fill="#111" />
                <circle className="pupil" cx="250" cy="200" r="5" fill="#111" />
              </g>
              <ellipse cx="232" cy="235" rx="6" ry="8" fill="#fff" opacity="0.8" />
            </g>
            <g className="face-happy">
              <path d="M 204 198 Q 214 188 224 198" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M 240 198 Q 250 188 260 198" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M 216 228 Q 232 252 248 228" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
            </g>
          </g>
        </g>
      </g>

      {/* Character 3 — Light Blue (dome, right) */}
      <g className="char-yellow">
        <g className="char-body">
          <path d="M 255 390 Q 255 230 345 230 Q 435 230 435 390 Z" fill="var(--c-yellow)" />
          <g className="char-face">
            <g className="face-default">
              <g className="eye-tracker">
                <circle className="pupil" cx="320" cy="300" r="6" fill="#111" />
                <circle className="pupil" cx="370" cy="300" r="6" fill="#111" />
              </g>
              <path d="M 325 335 Q 345 350 365 335" fill="none" stroke="#111" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            <g className="face-hidden">
              <line x1="310" y1="300" x2="330" y2="300" stroke="#111" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="360" y1="300" x2="380" y2="300" stroke="#111" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M 330 332 Q 345 332 360 332" fill="none" stroke="#111" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            <g className="face-visible">
              <g className="eye-tracker">
                <circle className="pupil" cx="320" cy="300" r="8" fill="#111" />
                <circle className="pupil" cx="370" cy="300" r="8" fill="#111" />
              </g>
              <ellipse cx="345" cy="338" rx="6" ry="8" fill="#111" opacity="0.7" />
            </g>
            <g className="face-happy">
              <path d="M 310 298 Q 320 288 330 298" fill="none" stroke="#111" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M 360 298 Q 370 288 380 298" fill="none" stroke="#111" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M 325 330 Q 345 358 365 330" fill="none" stroke="#111" strokeWidth="3" strokeLinecap="round" />
            </g>
          </g>
        </g>
      </g>

      {/* Character 4 — Medium Blue (large dome, foreground) */}
      <g className="char-orange">
        <g className="char-body">
          <path d="M 10 390 Q 10 240 165 240 Q 320 240 320 390 Z" fill="var(--c-orange)" />
          <g className="char-face">
            <g className="face-default">
              <g className="eye-tracker">
                <circle className="pupil" cx="130" cy="310" r="6" fill="#111" />
                <circle className="pupil" cx="200" cy="310" r="6" fill="#111" />
              </g>
              <path d="M 140 345 Q 165 360 190 345" fill="none" stroke="#111" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            <g className="face-hidden">
              <line x1="120" y1="310" x2="140" y2="310" stroke="#111" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="190" y1="310" x2="210" y2="310" stroke="#111" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M 145 343 Q 165 343 185 343" fill="none" stroke="#111" strokeWidth="2.5" strokeLinecap="round" />
            </g>
            <g className="face-visible">
              <g className="eye-tracker">
                <circle className="pupil" cx="130" cy="310" r="8" fill="#111" />
                <circle className="pupil" cx="200" cy="310" r="8" fill="#111" />
              </g>
              <ellipse cx="165" cy="348" rx="6" ry="8" fill="#111" opacity="0.7" />
            </g>
            <g className="face-happy">
              <path d="M 120 308 Q 130 298 140 308" fill="none" stroke="#111" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M 190 308 Q 200 298 210 308" fill="none" stroke="#111" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M 140 340 Q 165 368 190 340" fill="none" stroke="#111" strokeWidth="3" strokeLinecap="round" />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}

/* ═══════════════════════════════════════════════════════
   Login Component — ALL backend logic preserved exactly
   ═══════════════════════════════════════════════════════ */
function Login() {
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [focusState, setFocusState] = useState("none"); // none | email | password

  const navigate = useNavigate();
  const pageRef = useRef(null);

  /* ── Eye Tracking Engine ── */
  const mouseTarget = useRef({ x: 0, y: 0 });
  const mouseCurrent = useRef({ x: 0, y: 0 });
  const animRef = useRef(null);

  const startEyeTracking = useCallback(() => {
    const onMouseMove = (e) => {
      mouseTarget.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseTarget.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("mousemove", onMouseMove);

    const animate = () => {
      mouseCurrent.current.x += (mouseTarget.current.x - mouseCurrent.current.x) * 0.08;
      mouseCurrent.current.y += (mouseTarget.current.y - mouseCurrent.current.y) * 0.08;
      document.documentElement.style.setProperty("--mx", mouseCurrent.current.x);
      document.documentElement.style.setProperty("--my", mouseCurrent.current.y);
      animRef.current = requestAnimationFrame(animate);
    };
    animRef.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, []);

  useEffect(() => {
    const cleanup = startEyeTracking();
    return cleanup;
  }, [startEyeTracking]);

  /* ═══════════════════════════════════════
     BACKEND LOGIC — Exactly preserved
     ═══════════════════════════════════════ */

  // Auto redirect if already logged in
  useEffect(() => {
    fetch("http://localhost:8000/api/user-role/", {
      credentials: "include",
    })
      .then((res) => {
        if (!res.ok) return null;
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        if (data.role === "nurse") navigate("/nurse");
        if (data.role === "doctor") navigate("/doctor");
      })
      .catch(() => {});
  }, [navigate]);

  // Login handler — exact same API calls
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const csrfToken = getCookie("csrftoken");

      const response = await fetch("http://localhost:8000/api/login/", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": csrfToken,
        },
        body: JSON.stringify({ employee_id: employeeId, password }),
      });

      const data = await response.json();

      if (data.error) {
        // Trigger fail animation
        if (pageRef.current) {
          pageRef.current.classList.add("login-fail");
          setTimeout(() => pageRef.current?.classList.remove("login-fail"), 800);
        }
        setError(data.error);
        return;
      }

      // Success — trigger celebration animation
      if (pageRef.current) {
        pageRef.current.classList.add("login-success");
      }

      // Fetch role and redirect after animation
      const roleResponse = await fetch("http://localhost:8000/api/user-role/", {
        credentials: "include",
      });
      const roleData = await roleResponse.json();

      // Show success splashes then redirect
      setTimeout(() => {
        // Color splash circles
        const colors = ["#bfdbfe", "#c7d2fe", "#dbeafe"];
        const positions = [
          { x: 15, y: 35 },
          { x: 50, y: 60 },
          { x: 80, y: 30 },
        ];
        const splashSize = Math.max(window.innerWidth, window.innerHeight) * 3;

        colors.forEach((color, i) => {
          const circle = document.createElement("div");
          circle.className = "splash-circle";
          circle.style.width = splashSize + "px";
          circle.style.height = splashSize + "px";
          circle.style.background = color;
          circle.style.left = positions[i].x + "vw";
          circle.style.top = positions[i].y + "vh";
          circle.style.marginLeft = -(splashSize / 2) + "px";
          circle.style.marginTop = -(splashSize / 2) + "px";
          document.body.appendChild(circle);
        });

        // White wipe then redirect
        setTimeout(() => {
          const wipe = document.createElement("div");
          wipe.className = "white-wipe";
          document.body.appendChild(wipe);

          setTimeout(() => {
            // Clean up DOM elements
            document.querySelectorAll(".splash-circle, .white-wipe").forEach((el) => el.remove());

            if (roleData.role === "nurse") navigate("/nurse");
            else if (roleData.role === "doctor") navigate("/doctor");
            else setError("No role assigned");
          }, 1000);
        }, 1800);
      }, 1000);
    } catch {
      if (pageRef.current) {
        pageRef.current.classList.add("login-fail");
        setTimeout(() => pageRef.current?.classList.remove("login-fail"), 800);
      }
      setError("Server error. Try again.");
    }
  };

  /* ── Determine CSS class for focus state ── */
  let focusClass = "";
  if (focusState === "email") focusClass = "focus-email";
  else if (focusState === "password") {
    focusClass = showPassword ? "focus-password-visible" : "focus-password";
  }

  return (
    <div ref={pageRef} className={`login-page ${focusClass}`}>
      {/* Left panel — SVG Characters */}
      <div className="login-left">
        <CharactersSVG />
      </div>

      {/* Right panel — Form */}
      <div className="login-right">
        {/* Logo */}
        <div className="login-logo">
          <svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
            <rect x="18" y="4" width="12" height="30" rx="3" fill="#0084FF" />
            <rect x="6" y="12" width="36" height="12" rx="3" fill="#0084FF" />
            <ellipse cx="36" cy="38" rx="6" ry="3" fill="none" stroke="#0084FF" strokeWidth="1.5" />
            <ellipse cx="36" cy="42" rx="6" ry="3" fill="none" stroke="#0084FF" strokeWidth="1.5" />
          </svg>
          <div className="abcd">
            <h1>Apex Health</h1>
            <p>Medicine Redefined</p>
          </div>
        </div>

        {/* Login Form */}
        <div className="login-card">
          <h2 className="form-title form-slide">Welcome back!</h2>
          <p className="form-subtitle form-slide">Please enter your details</p>

          <form onSubmit={handleLogin}>
            <div className="form-group form-slide">
              <label>Employee ID</label>
              <div className="input-wrapper">
                <input
                  type="text"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  onFocus={() => setFocusState("email")}
                  onBlur={() => setFocusState("none")}
                  placeholder="e.g. EMP-A1B2C3"
                  required
                />
              </div>
            </div>

            <div className="form-group form-slide">
              <label>Password</label>
              <div className="input-wrapper">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setFocusState("password")}
                  onBlur={() => setFocusState("none")}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {error && <p className="login-error">{error}</p>}

            <div className="form-slide">
              <HolographicButton type="submit" fullWidth>
                Log In
              </HolographicButton>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Login;
