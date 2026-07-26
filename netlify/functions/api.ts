import { Handler } from '@netlify/functions';

export const handler: Handler = async (event, context) => {
  // Respon header agar tidak terkena CORS error
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS"
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers, body: "" };
  }

  // Mengembalikan respon dummy agar dashboard bisa merender tampilan
  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      status: "success",
      message: "Berhasil terhubung ke Netlify Functions",
      user: {
        nama: "FRISTA ANGGUN USNA SAFROMI",
        nis: "12345"
      },
      recaps: [], // Array kosong agar frontend tidak crash saat membaca .map()
      data: []
    }),
  };
};