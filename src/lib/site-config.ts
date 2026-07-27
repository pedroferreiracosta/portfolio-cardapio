// TODO: preencha com seus dados reais antes de publicar.
export const siteConfig = {
  name: "Seu Nome", // TODO
  role: "Desenvolvedor(a) front-end freelancer", // TODO: ajuste seu título/posicionamento
  bio: "TODO: duas ou três frases curtas sobre você — o que você faz, pra quem, e o que te diferencia.",
  whatsappNumber: "5500000000000", // TODO: DDI+DDD+número, só dígitos (ex: 5547999999999)
  email: "voce@exemplo.com", // TODO
  instagramUrl: "https://instagram.com/seu_usuario", // TODO
  githubUsername: process.env.GITHUB_USERNAME ?? "seu-usuario",
};

export function whatsappLink(message: string) {
  return `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
