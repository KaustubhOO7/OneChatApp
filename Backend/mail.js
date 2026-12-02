import nodemailer from "nodemailer";
import { MailtrapTransport } from "mailtrap";
import dotenv from "dotenv";
import path from "path";
import { htmlCode, textCode } from "./html.js";
import { client } from "./redis.js";

export const sendCustomEmail = async (to) => {
  let code = Math.random().toFixed(6) * 10 ** 6;
  if (code < 99999) {
    code = code + "0";
    code = Number(code);
  }

  console.log(to);
  console.log("Code in mail", code);
  const transport = nodemailer.createTransport(
    MailtrapTransport({
      token: process.env.TOKEN,
    }),
  );

  try {
    const response = transport.sendMail(
      {
        from: "OneChat <noreply@onechatcloud.org>",
        to: [to],
        subject: "Your OneChat Verification Code",
        html: htmlCode(code),
        text: textCode(code),
      },
      (error, info) => {
        if (error) return console.log(error);
        console.log(info);
      },
    );
    await client.set(`email:${to}`, code, {
      EX: 600,
    });
    return true;
  } catch (error) {
    console.error("Failed to send email via Mailtrap:", error);
    throw error;
  }
};
