import { useEffect, useState } from "react";
import { File, Paths } from "expo-file-system";

export type ServerId = "s1" | "s2" | "s3";

const DEFAULT_SERVER: ServerId = "s1";
const VALID: ServerId[] = ["s1", "s2", "s3"];

let fileRef: File | null = null;
const getFile = () => {
  if (!fileRef) fileRef = new File(Paths.document, "server.json");
  return fileRef;
};

let cache: ServerId | null = null;
let queue: Promise<unknown> = Promise.resolve();
const listeners = new Set<() => void>();

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

export function subscribeServer(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const isServer = (v: unknown): v is ServerId =>
  typeof v === "string" && (VALID as string[]).includes(v);

async function load(): Promise<ServerId> {
  if (cache) return cache;
  try {
    const file = getFile();
    if (!file.exists) {
      cache = DEFAULT_SERVER;
      return cache;
    }
    const parsed = JSON.parse(await file.text());
    cache = isServer(parsed?.server) ? parsed.server : DEFAULT_SERVER;
  } catch (error) {
    console.log("server load failed:", error);
    cache = DEFAULT_SERVER;
  }
  return cache!;
}

function persist(server: ServerId) {
  cache = server;
  try {
    const file = getFile();
    if (!file.exists) file.create();
    file.write(JSON.stringify({ server }));
  } catch (error) {
    console.log("server save failed:", error);
  }
  listeners.forEach((listener) => listener());
}

export async function getServer(): Promise<ServerId> {
  return load();
}

export function setServer(server: ServerId): Promise<void> {
  return enqueue(async () => {
    if (!isServer(server)) return;
    persist(server);
  });
}

export function useServer() {
  const [server, setServerState] = useState<ServerId>(cache ?? DEFAULT_SERVER);
  const [loaded, setLoaded] = useState<boolean>(cache !== null);

  useEffect(() => {
    let active = true;
    const sync = () =>
      getServer().then((s) => {
        if (!active) return;
        setServerState(s);
        setLoaded(true);
      });
    sync();
    const unsub = subscribeServer(sync);
    return () => {
      active = false;
      unsub();
    };
  }, []);

  return { server, loaded, setServer };
}