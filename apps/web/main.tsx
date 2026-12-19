import { Projects, Templates } from "./Projects";
import { useState, useEffect, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import {
  Plus,
  ArrowUpRight,
  ArrowRight,
  Moon,
  LogOut,
  Building2,
  Files,
} from "lucide-react";
import {
  type User,
  type Project,
  type Profile,
  request,
  api,
  inr,
} from "./model";
import Villa from "./Villa";
import "./style.css";
import "./v2.css";
const Studio = lazy(() => import("./Studio"));
function App() {
  const [user, set] = useState<User>(),
    [page, go] = useState("Loading"),
    [err, error] = useState(""),
    [busy, wait] = useState(false);
  const [project, show] = useState<Project>(),
    [people, list] = useState<(Profile & { id: string })[]>([]),
    [search, find] = useState("");
  const [template, pick] = useState(-1);
  const [ft, feet] = useState(true);
  async function refresh(next = "Projects") {
    set(await request<User>("/me"));
    go(next);
  }
  useEffect(() => {
    request<User | null>("/session")
      .then((u) => {
        if (u) set(u);
        go(u ? "Projects" : "Home");
      })
      .catch((e) => {
        go("Home");
        error(e.message);
      });
  }, []);
  async function run(f: () => Promise<void>) {
    error("");
    wait(true);
    try {
      await f();
    } catch (e) {
      error((e as Error).message);
    } finally {
      wait(false);
    }
  }
  async function load(id: string) {
    show(await request<Project>("/projects/" + id));
    go("Studio");
  }
  async function newProject(data: object) {
    const { id } = await request<{ id: string }>("/projects", data);
    await load(id);
  }
  function navigate(p: string) {
    error("");
    find("");
    go(p);
  }
  const profile = user?.profile;
  if (page === "Studio" && project)
    return (
      <Suspense fallback="Opening studio…">
        <Studio
          key={project.id + project.revision}
          project={project}
          back={() => run(() => refresh())}
          reload={() => load(project.id)}
        />
      </Suspense>
    );
  return (
    <>
      <header>
        <button
          className="brand"
          onClick={() => navigate(user ? "Projects" : "Home")}
        >
          <svg viewBox="0 0 40 40">
            <path
              fill="currentColor"
              d="M2 12 20 2l18 10-7 4-11-6-5 3 22 12v4L20 39 2 29l7-4 11 6 5-3L2 16Z"
            />
          </svg>
          SAYO
        </button>
        <span className="grow" />
        {user && <button onClick={() => navigate("Projects")}>Projects</button>}
        <button
          onClick={() =>
            run(async () => {
              list(await request("/directory"));
              navigate("Directory");
            })
          }
        >
          Engineers
        </button>
        {user ? (
          <>
            <button onClick={() => navigate("Profile")}>Profile</button>
            <button
              aria-label="Log out"
              onClick={() =>
                run(async () => {
                  await request("/logout", {});
                  set(undefined);
                  navigate("Home");
                })
              }
            >
              <LogOut />
            </button>
          </>
        ) : (
          <button onClick={() => navigate("Sign in")}>Sign in</button>
        )}
        <button
          aria-label="Toggle theme"
          onClick={() => document.body.classList.toggle("dark")}
        >
          <Moon />
        </button>
      </header>
      {busy && <progress />}
      {err && (
        <div role="alert" className="error">
          {err}
        </div>
      )}
      {page === "Loading" && "Loading…"}
      {page === "Home" && (
        <main className="wrap">
          <section className="hero">
            <div>
              <div className="eyebrow">CONSTRUCTION INTELLIGENCE</div>
              <h1>
                Land to
                <br />
                <em>Living.</em>
              </h1>
              <p>
                Draw a home, estimate materials and see what a change will cost
                before work begins.
              </p>
              <div className="actions">
                <button
                  className="primary"
                  onClick={() => navigate("Register")}
                >
                  Get started <ArrowRight />
                </button>
                <button
                  className="outline"
                  onClick={() =>
                    run(async () => {
                      const id = crypto.randomUUID();
                      await request("/register", {
                        name: "Asha · Demo",
                        email: id + "@example.invalid",
                        role: "Civil engineer",
                        password: crypto.randomUUID(),
                      });
                      await request("/profile", {
                        name: "Asha · Demo",
                        role: "Civil engineer",
                        location: "Chennai",
                        bio: "Fictional residential design practice",
                        properties: [
                          {
                            name: "Courtyard House",
                            year: "2025",
                            details: "A fictional two-storey villa.",
                          },
                        ],
                      });
                      set(await request<User>("/me"));
                      await newProject({
                        name: "Courtyard duplex · Demo",
                        template: 0,
                        width: 12.4,
                        depth: 16.6,
                        floors: 2,
                        variant: -1,
                      });
                    })
                  }
                  disabled={busy}
                >
                  Try demo <ArrowUpRight />
                </button>
              </div>
              <small>Demo access lasts for this session.</small>
            </div>
            <Villa />
          </section>
          <section className="features">
            {[
              [
                "01",
                "Imagine.",
                "Generate an editable plan from plot dimensions and bedroom count.",
              ],
              [
                "02",
                "Engineer.",
                "Inspect the same design in 3D and check quantities against local rates.",
              ],
              [
                "03",
                "Build.",
                "Compare kitchen moves against completed work, service routes and cost.",
              ],
            ].map(([num, t, d]) => (
              <article key={t}>
                <small>{num}</small>
                <h2>{t}</h2>
                <p>{d}</p>
              </article>
            ))}
          </section>
          <details>
            <summary>Can I build directly from a plan?</summary>All layouts and
            quantities are preliminary. Have qualified professionals review each
            discipline.
          </details>
          <details>
            <summary>Privacy and terms</summary>Local study tool. Records stay
            in this installation. Publishing shares your profile and property
            text with other visitors. Only publish with client consent. Local
            browser drafts and demo records can persist after logout.
          </details>
        </main>
      )}
      {["Sign in", "Register"].includes(page) && (
        <form
          className="card narrow"
          onSubmit={(e) => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(e.currentTarget));
            run(async () => {
              await request(page === "Register" ? "/register" : "/login", data);
              await refresh();
            });
          }}
        >
          <h2>{page}</h2>
          {page === "Register" && (
            <>
              <label>
                Full name
                <input required name="name" />
              </label>
              <label>
                Role
                <select name="role">
                  {[
                    "Civil engineer",
                    "Homeowner",
                    "Architect",
                    "Structural engineer",
                    "Contractor",
                    "Interior designer",
                    "Electrical professional",
                    "Plumbing professional",
                    "Site supervisor",
                    "Supplier",
                  ].map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </label>
            </>
          )}
          <label>
            Email
            <input type="email" name="email" required />
          </label>
          <label>
            Password · 10+ characters
            <input type="password" name="password" minLength={10} required />
          </label>
          <button disabled={busy} className="primary">
            {page}
          </button>
          <button
            type="button"
            onClick={() =>
              navigate(page === "Register" ? "Sign in" : "Register")
            }
          >
            {page === "Register" ? "Sign in" : "Register"}
          </button>
        </form>
      )}
      {page === "Projects" && user && (
        <Projects
          projects={user.projects}
          load={load}
          refresh={() => refresh()}
          create={newProject}
          start={() => {
            pick(-1);
            feet(true);
            navigate("New");
          }}
        />
      )}
      {page === "New" && (
        <form
          className="wizard"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget),
              n = (k: string) => Number(f.get(k)),
              u = ft ? 0.3048 : 1;
            run(() =>
              newProject({
                name: f.get("name"),
                location: f.get("location"),
                width: n("width") * u,
                depth: n("depth") * u,
                floors: n("floors"),
                variant: template >= 0 ? -1 : n("variant"),
                template: template >= 0 ? template : null,
                bedrooms: n("bedrooms"),
                budget: n("budget"),
              }),
            );
          }}
        >
          <section className="setup">
            <h2>New project</h2>
            <div className="actions">
              <button
                type="button"
                className={template === -2 ? "active" : ""}
                onClick={(e) => {
                  pick(-2);
                  (
                    e.currentTarget.form!.elements.namedItem(
                      "variant",
                    ) as HTMLSelectElement
                  ).value = "-1";
                }}
              >
                Blank plot
              </button>
              <button
                type="button"
                className={template === -1 ? "active" : ""}
                onClick={(e) => {
                  pick(-1);
                  (
                    e.currentTarget.form!.elements.namedItem(
                      "variant",
                    ) as HTMLSelectElement
                  ).value = "0";
                }}
              >
                Local rules
              </button>
            </div>
            <div hidden={template >= 0}>
              <label>
                Local brief · optional
                <input
                  name="brief"
                  placeholder="30 by 50 feet, G+1, three bedrooms, 35 lakh"
                />
              </label>
              <button
                type="button"
                onClick={(e) => {
                  const form = e.currentTarget.form!;
                  run(async () => {
                    const data = await request<Record<string, string | number>>(
                      "/brief",
                      { text: new FormData(form).get("brief") },
                    );
                    for (const [key, v] of Object.entries(data)) {
                      if (key === "unit") feet(v === "ft");
                      else
                        (
                          form.elements.namedItem(key) as HTMLInputElement
                        ).value = String(v);
                    }
                    error(
                      Object.keys(data).length
                        ? "Check matched fields · " +
                            Object.keys(data).join(", ")
                        : "No matches. Enter values below.",
                    );
                  });
                }}
              >
                Apply local rules
              </button>
              <small>
                {" "}
                Reads size, G+ levels, bedroom count per floor and lakh budget
                only.
              </small>
            </div>
            <label>
              Project name
              <input name="name" required />
            </label>
            <label>
              Location
              <input name="location" />
            </label>
            <label>
              Plot units
              <select
                value={ft ? "ft" : "m"}
                onChange={(e) => feet(e.target.value === "ft")}
              >
                <option>ft</option>
                <option>m</option>
              </select>
            </label>
            <div className="pair">
              {["width", "depth", "floors", "bedrooms", "budget"].map(
                (k, i) => (
                  <label key={k} hidden={template >= 0 && k === "bedrooms"}>
                    {k} {i === 4 ? "· INR" : ""}
                    <input
                      name={k}
                      type="number"
                      required
                      step={i < 2 ? "any" : 1}
                      min={1}
                      max={i === 2 ? 8 : i === 3 ? 5 : undefined}
                      defaultValue={[30, 50, 2, 3, 3500000][i]}
                    />
                  </label>
                ),
              )}
            </div>
            <label hidden={template >= 0}>
              Local layout rules
              <select name="variant">
                <option value="0">Three bays · 0.55 m margin</option>
                <option value="1">Two bays · 0.85 m margin</option>
                <option value="2">Reordered · 1.1 m margin</option>
                <option value="-1">Blank plot</option>
              </select>
            </label>
            <p>
              Generated examples include simulated progress, protected columns
              and illustrative rates. Choose blank for a fresh project.
            </p>
            <button disabled={busy} className="primary">
              Create project
            </button>
          </section>
          <Templates
            id={template}
            choose={(t) => {
              const form = document.querySelector<HTMLFormElement>(".wizard")!;
              pick(t.id);
              feet(false);
              const field = (n: string) =>
                form.elements.namedItem(n) as HTMLInputElement;
              for (const k of ["width", "depth", "floors"] as const)
                field(k).value = String(+t[k].toFixed(3));
              field("name").value ||= t.name;
              field("name").focus();
            }}
          />
        </form>
      )}
      {page === "Profile" && profile && user && (
        <main className="card">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              const updated = {
                ...profile,
                ...Object.fromEntries(f),
                public: f.has("public"),
              };
              run(async () => {
                await request("/profile", updated);
                await refresh("Profile");
                error("Profile saved");
              });
            }}
          >
            <h2>Professional profile</h2>
            {(["name", "role", "location", "bio"] as const).map((k) => (
              <label key={k}>
                {k}
                <input name={k} defaultValue={profile[k]} />
              </label>
            ))}
            <label>
              <input
                name="public"
                type="checkbox"
                defaultChecked={profile.public}
              />{" "}
              Publish profile and all property text with client permission
            </label>
            <button className="primary">Save profile</button>
          </form>
          <h3>Private certificates</h3>
          <label>
            PDF or image · 5 MB
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              onChange={(e) => {
                const f = new FormData();
                if (e.target.files?.length) {
                  f.append("file", e.target.files[0]);
                  run(async () => {
                    await request("/cert", f);
                    await refresh("Profile");
                  });
                }
              }}
            />
          </label>
          {user.certs.map((c) => (
            <p key={c.id}>
              <a href={api + "/cert/" + c.id}>{c.name}</a> · Unverified
            </p>
          ))}
          <h3>Completed properties</h3>
          {profile.properties.map((p, j) => (
            <p key={j}>
              {p.name} · {p.year} · {p.details}
            </p>
          ))}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget,
                property = Object.fromEntries(new FormData(form));
              run(async () => {
                await request("/profile", {
                  ...profile,
                  properties: [...profile.properties, property],
                });
                form.reset();
                await refresh("Profile");
              });
            }}
          >
            <label>
              Property name
              <input name="name" required />
            </label>
            <label>
              Year
              <input name="year" required />
            </label>
            <label>
              Details
              <input name="details" />
            </label>
            {profile.public && (
              <label>
                <input type="checkbox" required /> Client approved public
                display
              </label>
            )}
            <button className="primary">Add completed property</button>
          </form>
          <h3>Account</h3>
          <a href={api + "/export"}>
            Download personal data including certificates
          </a>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget,
                f = new FormData(form),
                remove = f.has("delete");
              if (
                remove &&
                !confirm(
                  "Permanently delete this account, certificates and projects?",
                )
              )
                return;
              run(async () => {
                await request("/account", {
                  password: f.get("password"),
                  newPassword: f.get("newPassword") || null,
                  delete: remove,
                });
                form.reset();
                if (remove) {
                  for (const key of Object.keys(localStorage))
                    if (user.projects.some((p) => key.startsWith(p.id + "-")))
                      localStorage.removeItem(key);
                  set(undefined);
                  navigate("Home");
                } else error("Other sessions closed. Account updated.");
              });
            }}
          >
            <label>
              Current password
              <input name="password" type="password" required />
            </label>
            <label>
              New password (optional)
              <input name="newPassword" type="password" minLength={10} />
            </label>
            <label>
              <input type="checkbox" name="delete" /> Delete account and all
              records
            </label>
            <button>Apply and revoke other sessions</button>
          </form>
        </main>
      )}
      {page === "Directory" && (
        <main className="wrap">
          <h2>Engineer directory</h2>
          <input
            placeholder="Search by name, location or expertise"
            value={search}
            onChange={(e) => find(e.target.value)}
          />
          {!people.length && <p>No profiles published yet.</p>}
          {people
            .filter((p) =>
              JSON.stringify(p).toLowerCase().includes(search.toLowerCase()),
            )
            .map((p) => (
              <article className="card" key={p.id}>
                <small>
                  {p.role} · {p.location} · Self-reported
                </small>
                <h2>{p.name}</h2>
                <p>{p.bio}</p>
                {p.properties.map((v, j) => (
                  <p key={j}>
                    {v.name} · {v.year} · {v.details}
                  </p>
                ))}
              </article>
            ))}
        </main>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
