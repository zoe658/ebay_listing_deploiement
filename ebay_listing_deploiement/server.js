const http = require("http");
const fs = require("fs");
const path = require("path");

// 🔒 compteur utilisateurs
let usage = {};
const LIMIT = 5;
const ADMIN_CODE = "moncode123"; // change si tu veux

const server = http.createServer((req, res) => {

  // ===== API =====
  if (req.url === "/generate" && req.method === "POST") {

    let body = "";

    req.on("data", chunk => {
      body += chunk.toString();
    });

    req.on("end", async () => {

      console.log("BODY RECU =", body);

      if (!body) {
        res.writeHead(400);
        return res.end(JSON.stringify({ fiche: "Aucun input reçu" }));
      }

      let input = "";
      let code = "";

      try {
        const parsed = JSON.parse(body);
        input = parsed.input;
        code = parsed.code;
      } catch {
        res.writeHead(400);
        return res.end(JSON.stringify({ fiche: "JSON invalide" }));
      }

      // 🔒 limite utilisateur
      const ip = req.socket.remoteAddress;

      if (code !== ADMIN_CODE) {
        usage[ip] = (usage[ip] || 0) + 1;

        if (usage[ip] > LIMIT) {
          return res.end(JSON.stringify({
            fiche: "Limite atteinte. Ajoute un code."
          }));
        }
      }

      try {
        const response = await fetch("https://api.openai.com/v1/responses", {
          method: "POST",
          headers: {
            "Authorization": "Bearer " + process.env.OPENAI_API_KEY,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            input: `Fais une fiche eBay optimisée pour : ${input}

- Titre vendeur
- Description claire
- Points forts
- Style professionnel avec emojis`
          })
        });

        const data = await response.json();
        console.log("GPT RESPONSE =", data);

        let text = "Erreur GPT";

        try {
          text = data.output[0].content[0].text;
        } catch {
          text = JSON.stringify(data);
        }

        // ===== 💾 SAUVEGARDE =====
        const folderPath = path.join(process.env.HOME, "Desktop", "fiches_ebay");

        // crée dossier si inexistant
        fs.mkdirSync(folderPath, { recursive: true });

        // nom fichier
        const filePath = path.join(folderPath, `fiche_${Date.now()}.txt`);

        // écrit fichier
        fs.writeFileSync(filePath, text);

        console.log("FICHIER SAUVEGARDE :", filePath);

        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ fiche: text }));

      } catch (err) {
        console.error(err);
        res.writeHead(500);
        res.end(JSON.stringify({ fiche: "Erreur serveur" }));
      }
    });

    return;
  }

  // ===== PAGE HTML =====
  const filePath = path.join(__dirname, "index.html");

  try {
    const content = fs.readFileSync(filePath);
    res.writeHead(200, { "Content-Type": "text/html" });
    res.end(content);
  } catch {
    res.writeHead(500);
    res.end("Erreur serveur");
  }
});

server.listen(3000, () => {
  console.log("http://localhost:3000");
});