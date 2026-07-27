// TODO: preencha com seus dados reais antes de publicar.
export const siteConfig = {
  name: "Pedro Ferreira",
  role: "Designer & desenvolvedor front-end freelancer", // TODO: ajuste seu título/posicionamento se quiser
  bio: "TODO: duas ou três frases curtas sobre você — o que você faz, pra quem, e o que te diferencia.",
  whatsappNumber: "5547999568478",
  email: "pedroferreiradesigner01@gmail.com",
  instagramUrl: "https://instagram.com/pedroecom_",
  githubUsername: process.env.GITHUB_USERNAME ?? "seu-usuario",
};

export function whatsappLink(message: string) {
  return `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
