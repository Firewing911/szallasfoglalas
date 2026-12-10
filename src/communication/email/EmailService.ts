import fs from "node:fs/promises";
import path from "node:path";
import Handlebars from "handlebars";
import * as nodemailer from "nodemailer";
import { env } from "../../config/env";
import { Guest } from "../../domain/entities/Guest";
import { logger } from "../../infrastructure/logging/logger";

const APP_NAME = "Szállásfoglalás";

export class EmailService {
  private transporter: nodemailer.Transporter | null = null;
  private welcomeTemplate: Handlebars.TemplateDelegate | null = null;

  async sendWelcome(guest: Guest): Promise<void> {
    if (!env.smtp.host) {
      logger.warn("Az SMTP_HOST nincs beállítva, az üdvözlő email nem lett elküldve");
      return;
    }

    const template = await this.getWelcomeTemplate();
    const info = await this.getTransporter().sendMail({
      from: env.smtp.from,
      to: guest.email,
      subject: `Üdvözlünk a ${APP_NAME} rendszerben!`,
      html: template({ name: guest.name, appName: APP_NAME }),
      text: `Üdvözlünk, ${guest.name}! Sikeresen regisztráltál a ${APP_NAME} rendszerben.`,
    });

    const previewUrl = nodemailer.getTestMessageUrl(info);
    logger.info(
      { messageId: info.messageId, previewUrl: previewUrl || undefined },
      "Üdvözlő email elküldve",
    );
  }

  private getTransporter(): nodemailer.Transporter {
    if (!this.transporter) {
      this.transporter = nodemailer.createTransport({
        host: env.smtp.host,
        port: env.smtp.port,
        secure: env.smtp.port === 465,
        auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
      });
    }
    return this.transporter;
  }

  private async getWelcomeTemplate(): Promise<Handlebars.TemplateDelegate> {
    if (!this.welcomeTemplate) {
      const templatePath = path.resolve(
        process.cwd(),
        "src",
        "communication",
        "email",
        "templates",
        "welcome.hbs",
      );
      this.welcomeTemplate = Handlebars.compile(await fs.readFile(templatePath, "utf-8"));
    }
    return this.welcomeTemplate;
  }
}
