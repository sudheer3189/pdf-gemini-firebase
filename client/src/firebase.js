import { initializeApp } from "firebase/app";

const firebaseConfig = {
  apiKey: "add_your_api_key_here",
  authDomain: "add_your_project_id_here.firebaseapp.com",
  projectId: "add_your_project_id_here",
  storageBucket: "add_your_project_id_here.appspot.com",
  messagingSenderId: "add_your_messaging_sender_id_here",
  appId: "add_your_app_id_here",
};

const app = initializeApp(firebaseConfig);

export default app;
