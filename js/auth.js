// 🔐 Login
function login() {
  const email = document.getElementById("email").value;
  const senha = document.getElementById("senha").value;

  if (!email || !senha) {
    alert("Informe email e senha");
    return;
  }

  auth
    .signInWithEmailAndPassword(email, senha)
    .then(() => {
      window.location.href = "index.html";
    })
    .catch(err => {
      console.error(err);
      alert("Email ou senha inválidos");
    });
}

// 🔓 Logout
function logout() {
  auth.signOut().then(() => {
    window.location.href = "login.html";
  });
}

// 🔒 Proteção de páginas
auth.onAuthStateChanged(user => {
  const isLogin = window.location.pathname.includes("login");

  if (!user && !isLogin) {
    window.location.href = "login.html";
  }
});

// 🆔 Helper global
function getUserId() {
  const user = auth.currentUser;
  return user ? user.uid : null;
}
