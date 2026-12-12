
import React, { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

const supabase =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey)
    : null;

const money = (value) =>
  new Intl.NumberFormat("en-PK", {
    style: "currency",
    currency: "PKR",
    maximumFractionDigits: 0
  }).format(Number(value) || 0);

export default function App() {
  const [page, setPage] = useState("home");
  const [category, setCategory] = useState("All");
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [user, setUser] = useState(null);
  const [admin, setAdmin] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [search, setSearch] = useState("");

  async function loadProducts() {
    if (!supabase) {
      setMessage("Store database configuration is required.");
      setLoading(false);
      return;
    }

    setLoading(true);

    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("active", true);

    if (error) {
      console.error("Product loading error:", error);
      setMessage("Products could not be loaded. Database setup needs checking.");
    } else {
      setProducts(data || []);
      setMessage("");
    }

    setLoading(false);
  }

  async function checkAdmin(currentUser) {
    if (!currentUser || !supabase) {
      setAdmin(false);
      return;
    }

    const { data, error } = await supabase
      .from("admin_users")
      .select("role")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    if (error) {
      console.error("Admin check error:", error);
      setAdmin(false);
      return;
    }

    setAdmin(data?.role === "admin");
  }

  useEffect(() => {
    loadProducts();

    if (!supabase) return;

    let mounted = true;

    async function getCurrentSession() {
      const { data } = await supabase.auth.getSession();

      if (!mounted) return;

      const currentUser = data.session?.user || null;
      setUser(currentUser);
      await checkAdmin(currentUser);
    }

    getCurrentSession();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        const currentUser = session?.user || null;
        setUser(currentUser);

        setTimeout(() => {
          if (mounted) checkAdmin(currentUser);
        }, 0);
      }
    );

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function login(event) {
    event.preventDefault();

    if (!supabase) {
      setMessage("Database configuration is missing.");
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      setMessage(error.message);
      return;
    }

    setPage("home");
    setPassword("");
    setMessage("Signed in successfully.");
  }

  async function logout() {
    if (supabase) {
      await supabase.auth.signOut();
    }

    setAdmin(false);
    setUser(null);
    setPage("home");
    setMessage("You have signed out.");
  }

  function addToCart(product) {
    setCart((old) => {
      const found = old.find((item) => item.id === product.id);

      if (found) {
        return old.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...old, { ...product, quantity: 1 }];
    });

    setMessage("Product added to your shopping bag.");
  }

  function removeFromCart(id) {
    setCart((old) => old.filter((item) => item.id !== id));
    setMessage("Product removed from your shopping bag.");
  }

  const total = cart.reduce(
    (sum, item) =>
      sum + Number(item.price || 0) * item.quantity,
    0
  );

  const visibleProducts = products.filter((product) => {
    const matchesCategory =
      category === "All" ||
      String(product.category || "").toLowerCase() ===
        category.toLowerCase();

    const matchesSearch = String(product.name || "")
      .toLowerCase()
      .includes(search.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  return (
    <div className="app">
      <header className="header">
        <button
          className="brand"
          onClick={() => setPage("home")}
        >
          THREADORA<span>.</span>
          <small>WEAR YOUR IDENTITY</small>
        </button>

        <nav className="navigation">
          <button onClick={() => setPage("home")}>HOME</button>
          <button onClick={() => setPage("shop")}>SHOP</button>

          <button
            onClick={() => {
              setCategory("Men");
              setPage("shop");
            }}
          >
            MEN
          </button>

          <button
            onClick={() => {
              setCategory("Women");
              setPage("shop");
            }}
          >
            WOMEN
          </button>

          <button onClick={() => setPage("about")}>
            ABOUT
          </button>
        </nav>

        <div className="header-actions">
          <button onClick={() => setPage("cart")}>
            BAG (
            {cart.reduce(
              (sum, item) => sum + item.quantity,
              0
            )}
            )
          </button>

          <button onClick={() => setPage("account")}>
            ACCOUNT
          </button>
        </div>
      </header>

      {message && (
        <div className="notice">
          {message}
          <button onClick={() => setMessage("")}>
            ×
          </button>
        </div>
      )}

      <main>
        {page === "home" && (
          <>
            <section className="hero">
              <div className="hero-content">
                <p className="eyebrow">
                  THE NEW STANDARD OF STYLE
                </p>

                <h1>
                  WEAR YOUR
                  <br />
                  IDENTITY.
                </h1>

                <p>
                  Discover a world of contemporary fashion.
                  Find the pieces that express who you are.
                </p>

                <button
                  className="gold-button"
                  onClick={() => setPage("shop")}
                >
                  EXPLORE COLLECTION
                </button>
              </div>
            </section>

            <section className="intro">
              <p className="eyebrow">
                DISCOVER THREADORA
              </p>

              <h2>STYLE IS PERSONAL.</h2>

              <p>
                A contemporary fashion destination for men
                and women in Pakistan.
              </p>
            </section>

            <section className="collection-section">
              <div className="section-title">
                <p className="eyebrow">
                  EXPLORE YOUR STYLE
                </p>

                <h2>OUR COLLECTIONS</h2>
              </div>

              <div className="collection-grid">
                <button
                  className="collection men"
                  onClick={() => {
                    setCategory("Men");
                    setPage("shop");
                  }}
                >
                  <span>MEN</span>
                  <small>
                    EXPLORE COLLECTION →
                  </small>
                </button>

                <button
                  className="collection women"
                  onClick={() => {
                    setCategory("Women");
                    setPage("shop");
                  }}
                >
                  <span>WOMEN</span>
                  <small>
                    EXPLORE COLLECTION →
                  </small>
                </button>
              </div>
            </section>

            <ProductSection
              products={visibleProducts.slice(0, 4)}
              loading={loading}
              addToCart={addToCart}
              setPage={setPage}
            />
          </>
        )}

        {page === "shop" && (
          <section className="page-section">
            <div className="section-title">
              <p className="eyebrow">
                THE THREADORA EDIT
              </p>

              <h2>OUR STORE</h2>
            </div>

            <input
              className="search"
              placeholder="Search products..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />

            <div className="filters">
              {["All", "Men", "Women"].map((item) => (
                <button
                  key={item}
                  className={
                    category === item ? "selected" : ""
                  }
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>

            <ProductSection
              products={visibleProducts}
              loading={loading}
              addToCart={addToCart}
              setPage={setPage}
            />
          </section>
        )}

        {page === "cart" && (
          <section className="page-section narrow">
            <p className="eyebrow">YOUR SELECTION</p>

            <h2>SHOPPING BAG</h2>

            {cart.length === 0 && (
              <p>Your shopping bag is empty.</p>
            )}

            {cart.map((item) => (
              <div className="cart-line" key={item.id}>
                <div>
                  <strong>{item.name}</strong>
                  <p>
                    {money(item.price)} × {item.quantity}
                  </p>
                </div>

                <button
                  onClick={() => removeFromCart(item.id)}
                >
                  REMOVE
                </button>
              </div>
            ))}

            <div className="cart-total">
              <strong>TOTAL</strong>
              <strong>{money(total)}</strong>
            </div>

            <button
              className="gold-button"
              disabled={cart.length === 0}
              onClick={() =>
                setMessage(
                  "Secure checkout and order submission will be enabled after backend setup."
                )
              }
            >
              CONTINUE TO CHECKOUT
            </button>
          </section>
        )}

        {page === "account" && (
          <section className="page-section narrow">
            <p className="eyebrow">
              YOUR THREADORA ACCOUNT
            </p>

            <h2>ACCOUNT LOGIN</h2>

            {!user ? (
              <form
                className="login-form"
                onSubmit={login}
              >
                <label>Email address</label>

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(event) =>
                    setEmail(event.target.value)
                  }
                />

                <label>Password</label>

                <input
                  type="password"
                  required
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                />

                <button className="gold-button">
                  SIGN IN
                </button>
              </form>
            ) : (
              <>
                <p>Signed in as {user.email}</p>

                <p>
                  {admin
                    ? "Administrator access detected."
                    : "Customer account."}
                </p>

                <button
                  className="gold-button"
                  onClick={logout}
                >
                  SIGN OUT
                </button>

                {admin && (
                  <button
                    className="outline-button"
                    onClick={() => setPage("admin")}
                  >
                    OPEN ADMIN PANEL
                  </button>
                )}
              </>
            )}
          </section>
        )}

        {page === "admin" && (
          <section className="page-section narrow">
            <p className="eyebrow">
              PRIVATE MANAGEMENT
            </p>

            <h2>THREADORA ADMIN</h2>

            {!admin ? (
              <p>
                Administrator access is required to view
                this area.
              </p>
            ) : (
              <>
                <p>
                  You are signed in with administrator
                  access.
                </p>

                <p>
                  Product management and other management
                  tools still need to be implemented.
                </p>

                <button
                  className="outline-button"
                  onClick={loadProducts}
                >
                  REFRESH STORE PRODUCTS
                </button>
              </>
            )}
          </section>
        )}

        {page === "about" && (
          <section className="page-section narrow">
            <p className="eyebrow">OUR STORY</p>

            <h2>MORE THAN FASHION.</h2>

            <p>
              THREADORA is a fashion destination built
              around individuality, contemporary style
              and personal expression.
            </p>

            <p>WEAR YOUR IDENTITY.</p>
          </section>
        )}
      </main>

      <footer className="footer">
        <h2>
          THREADORA<span>.</span>
        </h2>

        <p>WEAR YOUR IDENTITY.</p>

        <div>
          <button onClick={() => setPage("home")}>
            HOME
          </button>

          <button onClick={() => setPage("shop")}>
            SHOP
          </button>

          <button onClick={() => setPage("about")}>
            ABOUT
          </button>
        </div>

        <small>
          © {new Date().getFullYear()} THREADORA.
          ALL RIGHTS RESERVED.
        </small>
      </footer>
    </div>
  );
}

function ProductSection({
  products,
  loading,
  addToCart,
  setPage
}) {
  return (
    <section className="product-section">
      <div className="section-title">
        <p className="eyebrow">
          CURATED FOR YOU
        </p>

        <h2>FEATURED PRODUCTS</h2>
      </div>

      {loading ? (
        <p className="empty-state">
          Loading store...
        </p>
      ) : products.length === 0 ? (
        <div className="empty-state">
          <h3>OUR COLLECTION IS COMING SOON.</h3>

          <p>
            THREADORA has no published products yet.
            New collections will appear here when added
            through the store management system.
          </p>
        </div>
      ) : (
        <div className="product-grid">
          {products.map((product) => (
            <article
              className="product-card"
              key={product.id}
            >
              {product.image_url && (
                <img
                  src={product.image_url}
                  alt={product.name}
                />
              )}

              <div className="product-details">
                <p>{product.category}</p>

                <h3>{product.name}</h3>

                <strong>
                  {money(product.price)}
                </strong>

                <button
                  onClick={() => addToCart(product)}
                >
                  ADD TO BAG
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <button
        className="outline-button"
        onClick={() => setPage("shop")}
      >
        VIEW ALL PRODUCTS
      </button>
    </section>
  );
}
