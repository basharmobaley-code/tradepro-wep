export default async () => {
  const githubUrl = "https://github.com/basharmobaley-code/tradepro-wep/releases/latest/download/TradePro-ERP-Setup-2027.exe";
  const upstream = await fetch(githubUrl, { redirect: "follow" });

  if (!upstream.ok) {
    return new Response("تعذر تنزيل الملف حالياً، يرجى المحاولة لاحقاً.", { status: 502 });
  }

  const headers = new Headers();
  headers.set("Content-Type", "application/octet-stream");
  headers.set("Content-Disposition", 'attachment; filename="TradePro-ERP-Setup-2027.exe"');
  const contentLength = upstream.headers.get("content-length");
  if (contentLength) {
    headers.set("Content-Length", contentLength);
  }

  return new Response(upstream.body, {
    status: 200,
    headers
  });
};

export const config = {
  path: "/download/windows"
};