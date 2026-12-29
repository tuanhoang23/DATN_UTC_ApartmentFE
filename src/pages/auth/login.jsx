import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import {toast} from "react-toastify"
import "../../assets/css/login.css";
import { login } from "../../api/authApi";



function Login() {
  const [userName, setUserName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const defaultObjInput = {
    isValidUserName: true,
    isValidPassword: true,
  };

  const [objValidInput, setObjValidInput] = useState(defaultObjInput);

  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setObjValidInput(defaultObjInput);

    if (!userName) {
      toast.error("hãy nhập tài khoản của bạn");
      setObjValidInput({ ...defaultObjInput, isValidUserName: false });
      return;
    }

    if (!password) {
      toast.error("hãy nhập mật khẩu của bạn");
      setObjValidInput({ ...defaultObjInput, isValidPassword: false });
      return;
    }

    try {
      const response = await login(userName, password);

      console.log("Response:", response.data);

      if (response.data.authenticated) {
              localStorage.setItem("token", response.data.token);
        console.log("Đăng nhập thành công");
        const decodedToken = jwtDecode(response.data.token);
        const role = decodedToken.role;
        // Kiểm tra bắt buộc đổi mật khẩu ở lần đăng nhập đầu tiên
        if (response.data.mustChangePassword) {
          localStorage.setItem("mustChangePassword", "true");
          toast.info("Vui lòng đổi mật khẩu ở lần đăng nhập đầu tiên!");
          if (role === "RESIDENT" || role === "ROLE_RESIDENT") {
            return navigate("/resident/profile", { replace: true });
          }
          if (role === "SECURITY" || role === "ROLE_SECURITY") {
            return navigate("/security/profile", { replace: true });
          }
          return navigate("/admin", { replace: true });
        }
        localStorage.removeItem("mustChangePassword");
        if (role === "ADMIN" || role === "ROLE_ADMIN") {
          navigate("/admin");
        } else if (role === "RESIDENT" || role === "ROLE_RESIDENT") {
          navigate("/resident");
        } else if (role === "SECURITY" || role === "ROLE_SECURITY") {
          navigate("/security");
        } else {
          localStorage.removeItem("token");
          console.error("Role không hợp lệ:", role);
        }
                
        // Sau này có Dashboard thì bỏ comment:
        // navigate("/");
      } else {
        toast.error(response.data?.message || "Tài khoản hoặc mật khẩu không chính xác!");
      }
    } catch (error) {
      console.log("Login thất bại:", error);

      const serverMessage =
        typeof error.response?.data === "string"
          ? error.response.data
          : error.response?.data?.message;

      toast.error(serverMessage || "Tài khoản hoặc mật khẩu không chính xác!");
    }
  };

  return (
      <main className="cl-login02-demo">
      <section
        className="cl-login02"
        aria-labelledby="cl-login02-title"
      >
        <div className="cl-login02__card">

          <span
            className="cl-login02__mark"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" width="22" height="22">
              <path
                d="M12 3c5 0 9 3.6 9 8.5S17 20 12 20c-4.6 0-9-2.8-9-7.5S7 3 12 3Z"
                fill="#fff"
              />
              <circle
                cx="15"
                cy="10"
                r="2"
                fill="#0a0a0a"
              />
            </svg>
          </span>

          <div data-view="form">

            <h1
              className="cl-login02__title"
              id="cl-login02-title"
            >
              Sign in to future
            </h1>

            <p className="cl-login02__sub">
              Welcome to smart apartment
            </p>

            <form
              className="cl-login02__form"
              onSubmit={handleLogin}
              noValidate
            >

              {/* Username */}
              <div className="cl-login02__field">

                <label
                  className="cl-login02__label"
                  htmlFor="cl-login02-username"
                >
                  Username
                </label>

                <input
                  className={objValidInput.isValidUserName ? "cl-login02__input" : "is_invalid cl-login02__input"}
                  id="cl-login02-username"
                  name="username"
                  type="text"
                  value={userName}
                  onChange={(e) => {
                    setUserName(e.target.value);
                    setObjValidInput((prev) => ({ ...prev, isValidUserName: true }));
                  }}
                  autoComplete="username"
                  required
                  placeholder="Enter your username"
                />

              </div>

              {/* Password */}
              <div className="cl-login02__field">

                <div className="cl-login02__row">

                  <label
                    className="cl-login02__label"
                    htmlFor="cl-login02-pw"
                  >
                    Password
                  </label>

                  <a
                    className="cl-login02__link"
                    href="#"
                    onClick={(e) => e.preventDefault()}
                  >
                    Forgot?
                  </a>

                </div>

                <div className="cl-login02__pw">

                  <input
                    className={objValidInput.isValidPassword ? "cl-login02__input" : "is_invalid cl-login02__input"}
                    id="cl-login02-pw"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setObjValidInput((prev) => ({ ...prev, isValidPassword: true }));
                    }}
                    autoComplete="current-password"
                    required
                    minLength="1"
                  />

                  <button
                    className="cl-login02__eye"
                    type="button"
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    aria-pressed={showPassword}
                    onClick={() =>
                      setShowPassword(!showPassword)
                    }
                  >
                    {showPassword ? (
                      <svg
                        viewBox="0 0 24 24"
                        width="18"
                        height="18"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M3 3l18 18" />
                        <path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1" />
                        <path d="M6.6 6.6C3.9 8.3 2 12 2 12s3.6 7 10 7a9.8 9.8 0 0 0 5.4-1.6" />
                        <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                      </svg>
                    ) : (
                      <svg
                        viewBox="0 0 24 24"
                        width="18"
                        height="18"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
                        <circle
                          cx="12"
                          cy="12"
                          r="3"
                        />
                      </svg>
                    )}
                  </button>

                </div>

              </div>

              {/* Submit */}
              <button
                className="cl-login02__submit"
                type="submit"
              >
                Login
              </button>

            </form>

          </div>

        </div>

        <p className="cl-login02__demo">
          Smart Apartment
        </p>

      </section>
    </main>
  )
}
  


export default Login;
