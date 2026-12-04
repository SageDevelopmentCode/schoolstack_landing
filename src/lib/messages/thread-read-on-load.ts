/**
 * Loading a thread normally marks it read (the user opened it). Clients that pre-load threads
 * the user has not opened yet (the mobile inbox warms recent threads so they open instantly)
 * send `markRead=0`, so a glance at the inbox doesn't clear unread messages on the server.
 * Anything else, including no param (web, older app versions), keeps marking the thread read.
 */
export const THREAD_MARK_READ_PARAM = "markRead";

export function shouldMarkThreadReadOnLoad(searchParams: URLSearchParams): boolean {
  return searchParams.get(THREAD_MARK_READ_PARAM) !== "0";
}
