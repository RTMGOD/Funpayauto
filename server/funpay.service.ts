/**
 * FunPay Service — интеграция с FunPay через Golden Key
 * Реализует прямые HTTP-запросы к FunPay API (неофициальный)
 */
import axios from "axios";
import * as cheerio from "cheerio";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type CheerioEl = any;

const FUNPAY_BASE = "https://funpay.com";

interface FunPayAccountInfo {
  userId: string;
  username: string;
  balance: string;
  isOnline: boolean;
  activeLots: number;
  activeOrders: number;
  csrfToken: string;
  phpsessid: string;
}

interface FunPayLot {
  id: string;
  title: string;
  price: number;
  categoryId: string;
  categoryName: string;
  isActive: boolean;
}

interface RaiseResult {
  success: boolean;
  message: string;
  waitSeconds?: number;
}

function buildHeaders(goldenKey: string, extra: Record<string, string> = {}) {
  return {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    Cookie: `golden_key=${goldenKey}`,
    Referer: "https://funpay.com/",
    Origin: "https://funpay.com",
    ...extra,
  };
}

export async function getAccountInfo(goldenKey: string): Promise<FunPayAccountInfo> {
  const resp = await axios.get(`${FUNPAY_BASE}/`, {
    headers: buildHeaders(goldenKey),
    timeout: 15000,
    maxRedirects: 5,
  });

  const html = resp.data as string;
  const $ = cheerio.load(html);

  // Extract CSRF token
  const csrfToken =
    $('meta[name="csrf-token"]').attr("content") ||
    $('input[name="_token"]').val() as string ||
    "";

  // Extract phpsessid from Set-Cookie
  const cookies = (resp.headers["set-cookie"] || []) as string[];
  let phpsessid = "";
  for (const c of cookies) {
    const m = c.match(/PHPSESSID=([^;]+)/);
    if (m) { phpsessid = m[1]; break; }
  }

  // Extract user info from page
  const username =
    $(".username").first().text().trim() ||
    $('[data-href*="/users/"]').first().text().trim() ||
    $(".user-link-name").first().text().trim() ||
    "Unknown";

  const balance =
    $(".badge-balance").first().text().trim() ||
    $(".user-balance-value").first().text().trim() ||
    "0 ₽";

  // Extract user ID from profile link
  const profileHref = $('a[href*="/users/"]').first().attr("href") || "";
  const userIdMatch = profileHref.match(/\/users\/(\d+)/);
  const userId = userIdMatch ? userIdMatch[1] : "";

  // Count active lots
  const activeLots = parseInt($(".lots-count").first().text().trim() || "0", 10);

  return {
    userId,
    username,
    balance,
    isOnline: true,
    activeLots,
    activeOrders: 0,
    csrfToken,
    phpsessid,
  };
}

export async function raiseLots(
  goldenKey: string,
  categoryId: string,
  nodeIds: string[]
): Promise<RaiseResult> {
  try {
    // First get CSRF token
    const info = await getAccountInfo(goldenKey);

    const payload = new URLSearchParams();
    payload.append("game_id", categoryId);
    if (nodeIds.length > 0) {
      payload.append("node_id", nodeIds[0]);
      for (const nid of nodeIds) {
        payload.append("node_ids[]", nid);
      }
    }

    const resp = await axios.post(`${FUNPAY_BASE}/lots/raise`, payload.toString(), {
      headers: {
        ...buildHeaders(goldenKey),
        "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
        "X-Requested-With": "XMLHttpRequest",
        Cookie: `golden_key=${goldenKey}; PHPSESSID=${info.phpsessid}`,
      },
      timeout: 15000,
    });

    const data = resp.data as { error?: boolean; msg?: string; ok?: boolean };

    if (data.error) {
      const msg = data.msg || "Ошибка поднятия";
      const waitMatch = msg.match(/(\d+)/);
      const waitSeconds = waitMatch ? parseInt(waitMatch[1], 10) * 60 : undefined;
      return { success: false, message: msg, waitSeconds };
    }

    return { success: true, message: "Лоты успешно подняты" };
  } catch (err: unknown) {
    const error = err as { message?: string };
    return { success: false, message: error?.message || "Неизвестная ошибка" };
  }
}

export async function getLotFields(
  goldenKey: string,
  lotId: string
): Promise<Record<string, string>> {
  const resp = await axios.get(`${FUNPAY_BASE}/lots/offerEdit?offer=${lotId}`, {
    headers: {
      ...buildHeaders(goldenKey),
      "X-Requested-With": "XMLHttpRequest",
      Accept: "*/*",
    },
    timeout: 15000,
  });

  const data = resp.data as { html?: string };
  if (!data.html) return {};

  const $ = cheerio.load(data.html);
  const result: Record<string, string> = {};

  $("input").each((_: number, el: CheerioEl) => {
    const name = $(el).attr("name");
    const value = $(el).val() as string;
    if (name) result[name] = value || "";
  });
  $("textarea").each((_: number, el: CheerioEl) => {
    const name = $(el).attr("name");
    if (name) result[name] = $(el).text() || "";
  });
  $("select").each((_: number, el: CheerioEl) => {
    const name = $(el).attr("name");
    const selected = $(el).find("option:selected").val() as string;
    if (name) result[name] = selected || "";
  });

  return result;
}

export async function saveLot(
  goldenKey: string,
  phpsessid: string,
  fields: Record<string, string>
): Promise<{ success: boolean; message: string }> {
  const payload = new URLSearchParams({ ...fields, location: "trade" });

  const resp = await axios.post(`${FUNPAY_BASE}/lots/offerSave`, payload.toString(), {
    headers: {
      ...buildHeaders(goldenKey),
      "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
      "X-Requested-With": "XMLHttpRequest",
      Cookie: `golden_key=${goldenKey}; PHPSESSID=${phpsessid}`,
    },
    timeout: 15000,
  });

  const data = resp.data as { error?: string | boolean; ok?: boolean };
  if (data.error) {
    return { success: false, message: String(data.error) };
  }
  return { success: true, message: "Лот сохранён" };
}

export async function getUserLots(
  goldenKey: string,
  userId: string
): Promise<FunPayLot[]> {
  try {
    const resp = await axios.get(`${FUNPAY_BASE}/users/${userId}/`, {
      headers: buildHeaders(goldenKey),
      timeout: 15000,
    });

    const html = resp.data as string;
    const $ = cheerio.load(html);
    const lots: FunPayLot[] = [];

    $(".tc-item").each((_: number, el: CheerioEl) => {
      const href = $(el).find("a").attr("href") || "";
      const idMatch = href.match(/\/lots\/offer\?id=(\d+)/);
      const id = idMatch ? idMatch[1] : "";
      const title = $(el).find(".tc-desc-text").text().trim();
      const priceText = $(el).find(".tc-price").text().trim().replace(/[^\d.,]/g, "");
      const price = parseFloat(priceText.replace(",", ".")) || 0;

      if (id) {
        lots.push({
          id,
          title: title || "Без названия",
          price,
          categoryId: "",
          categoryName: "",
          isActive: true,
        });
      }
    });

    return lots;
  } catch {
    return [];
  }
}

export async function getChats(goldenKey: string): Promise<Array<{
  id: string;
  name: string;
  lastMessage: string;
  unread: number;
}>> {
  try {
    const resp = await axios.get(`${FUNPAY_BASE}/chat/`, {
      headers: {
        ...buildHeaders(goldenKey),
        "X-Requested-With": "XMLHttpRequest",
      },
      timeout: 15000,
    });

    const html = resp.data as string;
    const $ = cheerio.load(html);
    const chats: Array<{ id: string; name: string; lastMessage: string; unread: number }> = [];

    $(".chat-item, .contact-item").each((_: number, el: CheerioEl) => {
      const href = $(el).find("a").attr("href") || "";
      const idMatch = href.match(/\/chat\/\?node=(\d+)/);
      const id = idMatch ? idMatch[1] : "";
      const name = $(el).find(".contact-name, .chat-name").text().trim();
      const lastMessage = $(el).find(".contact-last-message, .chat-last-msg").text().trim();
      const unreadText = $(el).find(".badge, .unread-count").text().trim();
      const unread = parseInt(unreadText, 10) || 0;

      if (id) {
        chats.push({ id, name, lastMessage, unread });
      }
    });

    return chats;
  } catch {
    return [];
  }
}

export async function getChatMessages(
  goldenKey: string,
  chatId: string
): Promise<Array<{ id: string; text: string; author: string; isOwn: boolean; timestamp: number }>> {
  try {
    const resp = await axios.get(`${FUNPAY_BASE}/chat/?node=${chatId}`, {
      headers: buildHeaders(goldenKey),
      timeout: 15000,
    });

    const html = resp.data as string;
    const $ = cheerio.load(html);
    const messages: Array<{ id: string; text: string; author: string; isOwn: boolean; timestamp: number }> = [];

    $(".message-item, .chat-message").each((_: number, el: CheerioEl) => {
      const id = $(el).attr("data-id") || String(Math.random());
      const text = $(el).find(".message-text, .chat-msg-text").text().trim();
      const author = $(el).find(".message-author, .chat-author").text().trim();
      const isOwn = $(el).hasClass("own") || $(el).hasClass("message-own");
      messages.push({ id, text, author, isOwn, timestamp: Date.now() });
    });

    return messages;
  } catch {
    return [];
  }
}

export async function sendChatMessage(
  goldenKey: string,
  phpsessid: string,
  chatId: string,
  text: string
): Promise<{ success: boolean }> {
  try {
    const payload = new URLSearchParams({
      node: chatId,
      text,
    });

    await axios.post(`${FUNPAY_BASE}/chat/send`, payload.toString(), {
      headers: {
        ...buildHeaders(goldenKey),
        "Content-Type": "application/x-www-form-urlencoded",
        "X-Requested-With": "XMLHttpRequest",
        Cookie: `golden_key=${goldenKey}; PHPSESSID=${phpsessid}`,
      },
      timeout: 15000,
    });

    return { success: true };
  } catch {
    return { success: false };
  }
}
