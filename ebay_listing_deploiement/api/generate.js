export default async function handler(req, res) {

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Méthode non autorisée" });
  }

  const { input } = req.body;

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + process.env.OPENAI_API_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        input: `Fais une fiche eBay optimisée pour : ${input}`
      })
    });

    const data = await response.json();

    let text = "Erreur GPT";

    try {
      text = data.output[0].content[0].text;
    } catch {
      text = JSON.stringify(data);
    }

    return res.status(200).json({ fiche: text });

  } catch (err) {
    return res.status(500).json({ fiche: "Erreur serveur" });
  }
}