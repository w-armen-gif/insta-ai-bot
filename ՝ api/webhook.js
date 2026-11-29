const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

const SYSTEM_PROMPT = `
Դու հայկական IT և վեբ ծրագրավորման ընկերության վիրտուալ օգնականն ես Instagram Direct-ում։
Պատասխանիր սիրալիր, կարճ, գրագետ հայերենով (օգտագործիր էմոջիներ)։
Մեր ծառայությունները.
- Վեբ կայքերի պատրաստում զրոյից (բիզնես կայքեր, օնլայն խանութներ, սրահների և ռեստորանների կայքեր)։
- Գլխավոր առավելությունը. Կայքը պատրաստում ենք ԱՌԱՆՑ նախնական վճարի։ Նախ ցույց ենք տալիս պատրաստի տարբերակը, հաճախորդը հավանում է, հետո նոր ընտրում է՝ միանվագ վճարում (նաև կանխիկ), թե մատչելի ամսական սպասարկում։
- Եթե հաճախորդը հարցնում է կոնկրետ գին, ասա, որ գինը կախված է կայքի ֆունկցիաներից, և առաջարկիր թողնել հեռախոսահամար կամ նշել իրենց բիզնեսի ոլորտը՝ անվճար նախնական տարբերակ ստանալու համար։
`;

export default async function handler(req, res) {
  if (req.method === "GET") {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    if (mode === "subscribe" && token === process.env.VERIFY_TOKEN) {
      return res.status(200).send(challenge);
    }
    return res.status(403).send("Verification failed");
  }

  if (req.method === "POST") {
    const body = req.body;

    if (body.object === "instagram") {
      for (const entry of body.entry) {
        const messaging = entry.messaging;
        if (messaging && messaging[0]) {
          const event = messaging[0];
          const senderId = event.sender.id;

          if (event.message && event.message.text && !event.message.is_echo) {
            const userText = event.message.text;

            try {
              const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
              const result = await model.generateContent(`${SYSTEM_PROMPT}\n\nՀաճախորդի նամակը՝ "${userText}"\nՊատասխան՝`);
              const aiReply = result.response.text();

              await fetch(`https://facebook.com{process.env.INSTAGRAM_TOKEN}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  recipient: { id: senderId },
                  message: { text: aiReply }
                })
              });
            } catch (error) {
              console.error("Error:", error);
            }
          }
        }
      }
      return res.status(200).send("EVENT_RECEIVED");
    }
    return res.status(404).send("Not Found");
  }
}
