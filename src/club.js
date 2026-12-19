export async function request(path, method = "GET", body, headers = {}) {
  const res = await fetch("/api/" + path, {
    method,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok || !data)
    throw Object.assign(
      Error(data?.message || "The club is unavailable. Try again shortly."),
      { status: res.status },
    );
  return data;
}
export function signIn() {
  const d = document.querySelector("#login"),
    form = d.querySelector("form"),
    btn = form.querySelector("button"),
    msg = form.querySelector("[role=status]");
  return new Promise((resolve) => {
    let timer,
      popup,
      ok = false,
      checking = false;
    d.onclose = () => {
      clearInterval(timer);
      resolve(ok);
    };
    if (["localhost", "127.0.0.1"].includes(location.hostname)) {
      btn.disabled = true;
      msg.textContent =
        "Local preview only. Try the Christmas invitation on the home page to make a sample yearbook without signing in.";
      d.showModal();
      return;
    }
    btn.disabled = false;
    msg.textContent = "";
    form.onsubmit = async (e) => {
      e.preventDefault();
      popup = window.open("about:blank", "_blank");
      if (!popup) {
        msg.textContent =
          "Allow pop-ups or open this card in Safari or Chrome.";
        return;
      }
      popup.opener = null;
      btn.disabled = true;
      try {
        const result = await request("auth/start", "POST", {});
        if (!d.open) {
          popup.close();
          return;
        }
        popup.location.replace(result.url);
        msg.textContent = "Finish signing in with Shopify, then return here.";
        const started = Date.now();
        timer = setInterval(async () => {
          if (checking) return;
          checking = true;
          try {
            const session = await request("v1/session");
            if (session.user && d.open) {
              ok = true;
              popup.close();
              d.close();
              return;
            }
          } catch {
          } finally {
            checking = false;
          }
          if (popup.closed || Date.now() - started > 600000) {
            clearInterval(timer);
            btn.disabled = false;
            msg.textContent = "If sign-in didn’t finish, try again.";
          }
        }, 1800);
      } catch (err) {
        popup.close();
        btn.disabled = false;
        msg.textContent = err.message;
      }
    };
    d.showModal();
  });
}
