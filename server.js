require("dotenv").config();

const app = require("./app");

const port = process.env.PORT || 3000;

const server = app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});

server.on("close", () => {
  console.log("SERVER CLOSED");
});

server.on("error", (err) => {
  console.error("SERVER ERROR:", err);
});
