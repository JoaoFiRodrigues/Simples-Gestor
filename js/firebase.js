const firebaseConfig = {
  apiKey: "AIzaSyCSiL5u-drVd8MQNRk184YHP7op9wwhXUE",
  authDomain: "sistema-para-comercios.firebaseapp.com",
  projectId: "sistema-para-comercios",
  storageBucket: "sistema-para-comercios.appspot.com",
  messagingSenderId: "164893763324",
  appId: "1:164893763324:web:844d8a7bbbf23caa5ad979"
};

firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.firestore();
