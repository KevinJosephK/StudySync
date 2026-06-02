import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const API_BASE = "http://127.0.0.1:8000";

function App() {
  const [token, setToken] = useState(localStorage.getItem("studysync_token") || "");
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("studysync_user") || "null"));
  const [authMode, setAuthMode] = useState("login");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [courses, setCourses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [courseForm, setCourseForm] = useState({ title: "", code: "", color: "#4f46e5" });
  const [assignmentForm, setAssignmentForm] = useState({
    title: "",
    due_date: "",
    priority: "Medium",
    course_id: "",
  });
  const [error, setError] = useState("");

  const authHeaders = useMemo(() => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  }), [token]);

  async function request(path, options = {}) {
    const response = await fetch(`${API_BASE}${path}`, options);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.detail || "Something went wrong.");
    }

    return data;
  }

  async function loadData() {
    if (!token) return;

    try {
      const [courseData, assignmentData, dashboardData] = await Promise.all([
        request("/courses", { headers: authHeaders }),
        request("/assignments", { headers: authHeaders }),
        request("/dashboard", { headers: authHeaders }),
      ]);

      setCourses(courseData);
      setAssignments(assignmentData);
      setDashboard(dashboardData);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    loadData();
  }, [token]);

  async function handleAuth(event) {
    event.preventDefault();
    setError("");

    const path = authMode === "login" ? "/auth/login" : "/auth/register";
    const body = authMode === "login"
      ? { email: authForm.email, password: authForm.password }
      : authForm;

    try {
      const data = await request(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      localStorage.setItem("studysync_token", data.access_token);
      localStorage.setItem("studysync_user", JSON.stringify(data.user));
      setToken(data.access_token);
      setUser(data.user);
      setAuthForm({ name: "", email: "", password: "" });
    } catch (err) {
      setError(err.message);
    }
  }

  function logout() {
    localStorage.removeItem("studysync_token");
    localStorage.removeItem("studysync_user");
    setToken("");
    setUser(null);
    setCourses([]);
    setAssignments([]);
    setDashboard(null);
  }

  async function createCourse(event) {
    event.preventDefault();
    setError("");

    try {
      await request("/courses", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify(courseForm),
      });

      setCourseForm({ title: "", code: "", color: "#4f46e5" });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteCourse(id) {
    try {
      await request(`/courses/${id}`, {
        method: "DELETE",
        headers: authHeaders,
      });

      loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function createAssignment(event) {
    event.preventDefault();
    setError("");

    const body = {
      title: assignmentForm.title,
      due_date: assignmentForm.due_date,
      priority: assignmentForm.priority,
      course_id: assignmentForm.course_id ? Number(assignmentForm.course_id) : null,
    };

    try {
      await request("/assignments", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify(body),
      });

      setAssignmentForm({
        title: "",
        due_date: "",
        priority: "Medium",
        course_id: "",
      });
      loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggleAssignment(id) {
    try {
      await request(`/assignments/${id}/toggle`, {
        method: "PATCH",
        headers: authHeaders,
      });

      loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteAssignment(id) {
    try {
      await request(`/assignments/${id}`, {
        method: "DELETE",
        headers: authHeaders,
      });

      loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  function getCourse(courseId) {
    return courses.find((course) => course.id === courseId);
  }

  if (!token) {
    return (
      <main className="authPage">
        <section className="authCard">
          <p className="eyebrow">Academic Productivity</p>
          <h1>StudySync</h1>
          <p className="subtitle">Track courses, assignments, deadlines, and academic progress in one dashboard.</p>

          <div className="authTabs">
            <button className={authMode === "login" ? "active" : ""} onClick={() => setAuthMode("login")}>Login</button>
            <button className={authMode === "register" ? "active" : ""} onClick={() => setAuthMode("register")}>Register</button>
          </div>

          <form onSubmit={handleAuth} className="form">
            {authMode === "register" && (
              <input
                value={authForm.name}
                onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                placeholder="Name"
                required
              />
            )}

            <input
              type="email"
              value={authForm.email}
              onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
              placeholder="Email"
              required
            />

            <input
              type="password"
              value={authForm.password}
              onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
              placeholder="Password"
              required
            />

            <button>{authMode === "login" ? "Login" : "Create Account"}</button>
          </form>

          {error && <p className="error">{error}</p>}
        </section>
      </main>
    );
  }

  return (
    <main className="page">
      <header className="topbar">
        <div>
          <p className="eyebrow">Welcome back</p>
          <h1>StudySync</h1>
          <p>Logged in as {user?.name}</p>
        </div>
        <button onClick={logout} className="secondary">Logout</button>
      </header>

      {error && <p className="error">{error}</p>}

      <section className="statsGrid">
        <article className="statCard">
          <p>Total Assignments</p>
          <h2>{dashboard?.total_assignments ?? 0}</h2>
        </article>
        <article className="statCard">
          <p>Completed</p>
          <h2>{dashboard?.completed_assignments ?? 0}</h2>
        </article>
        <article className="statCard">
          <p>Overdue</p>
          <h2>{dashboard?.overdue_assignments ?? 0}</h2>
        </article>
        <article className="statCard">
          <p>Completion Rate</p>
          <h2>{dashboard?.completion_rate ?? 0}%</h2>
        </article>
      </section>

      <section className="layout">
        <div className="panel">
          <h2>Add Course</h2>
          <form onSubmit={createCourse} className="form">
            <input
              value={courseForm.title}
              onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
              placeholder="Course title, e.g. Data Structures"
              required
            />
            <input
              value={courseForm.code}
              onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })}
              placeholder="Course code, e.g. CS112"
              required
            />
            <input
              type="color"
              value={courseForm.color}
              onChange={(e) => setCourseForm({ ...courseForm, color: e.target.value })}
            />
            <button>Add Course</button>
          </form>

          <div className="courseList">
            {courses.map((course) => (
              <article className="courseItem" key={course.id} style={{ borderLeftColor: course.color }}>
                <div>
                  <strong>{course.code}</strong>
                  <p>{course.title}</p>
                </div>
                <button className="smallDanger" onClick={() => deleteCourse(course.id)}>Delete</button>
              </article>
            ))}
          </div>
        </div>

        <div className="panel">
          <h2>Add Assignment</h2>
          <form onSubmit={createAssignment} className="form">
            <input
              value={assignmentForm.title}
              onChange={(e) => setAssignmentForm({ ...assignmentForm, title: e.target.value })}
              placeholder="Assignment title"
              required
            />
            <input
              type="date"
              value={assignmentForm.due_date}
              onChange={(e) => setAssignmentForm({ ...assignmentForm, due_date: e.target.value })}
              required
            />
            <select
              value={assignmentForm.priority}
              onChange={(e) => setAssignmentForm({ ...assignmentForm, priority: e.target.value })}
            >
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>
            <select
              value={assignmentForm.course_id}
              onChange={(e) => setAssignmentForm({ ...assignmentForm, course_id: e.target.value })}
            >
              <option value="">No course</option>
              {courses.map((course) => (
                <option value={course.id} key={course.id}>{course.code}</option>
              ))}
            </select>
            <button>Add Assignment</button>
          </form>
        </div>
      </section>

      <section className="panel">
        <h2>Assignments</h2>
        <div className="assignmentList">
          {assignments.length === 0 && <p className="muted">No assignments yet. Add one above.</p>}

          {assignments.map((assignment) => {
            const course = getCourse(assignment.course_id);

            return (
              <article className={`assignmentItem ${assignment.completed ? "completed" : ""}`} key={assignment.id}>
                <div>
                  <h3>{assignment.title}</h3>
                  <p>
                    Due {assignment.due_date} • {assignment.priority} priority
                    {course ? ` • ${course.code}` : ""}
                  </p>
                </div>

                <div className="assignmentActions">
                  <button className="secondary" onClick={() => toggleAssignment(assignment.id)}>
                    {assignment.completed ? "Undo" : "Complete"}
                  </button>
                  <button className="smallDanger" onClick={() => deleteAssignment(assignment.id)}>Delete</button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
