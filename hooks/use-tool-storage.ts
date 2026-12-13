"use client"

// useToolStorage —— 把工具的输入与状态自动同步到 sessionStorage
// 关键约束：100% 浏览器本地；不发任何网络；标签关闭即丢失（避免长期遗留敏感数据）
//
// 用法：
//   const [seq, setSeq] = useToolStorage("tm-calculator:input", "")
//
// 设计说明：
// - sessionStorage 而非 localStorage：用户期望"换标签 / 关浏览器 = 清零"
// - 防抖写入（200 ms）：避免在 onChange 中高频写入
// - 序列化失败时自动降级为内存态，不影响功能

import { useCallback, useEffect, useRef, useState } from "react"

interface Options<T> {
  /** 自定义序列化（默认 JSON.stringify） */
  serialize?: (value: T) => string
  /** 自定义反序列化 */
  deserialize?: (raw: string) => T
  /** 写入防抖间隔（ms），默认 200 */
  debounceMs?: number
}

const PREFIX = "biotools:tool:"

function defaultSerialize<T>(value: T) {
  return JSON.stringify(value)
}

export function useToolStorage<T>(
  key: string,
  initialValue: T | (() => T),
  options?: Options<T>,
): [T, (value: T | ((prev: T) => T)) => void, () => void] {
  const fullKey = `${PREFIX}${key}`
  const serialize = options?.serialize ?? defaultSerialize
  const debounceMs = options?.debounceMs ?? 200

  const initial = () => typeof initialValue === "function" ? (initialValue as () => T)() : initialValue
  const [draft, setDraft] = useState(() => {
    try {
      const raw = window.sessionStorage.getItem(fullKey)
      if (raw !== null) {
        const value: T = options?.deserialize ? options.deserialize(raw) : JSON.parse(raw)
        return { value, dirty: false }
      }
    } catch {
      // Browser storage may be disabled.
    }
    return { value: initial(), dirty: false }
  })

  const pending = useRef<(() => void) | null>(null)

  // Cancel only the timer on edits. Flush the last committed value on navigation.
  useEffect(() => {
    const flush = () => pending.current?.()
    window.addEventListener("pagehide", flush)
    return () => {
      window.removeEventListener("pagehide", flush)
      flush()
    }
  }, [fullKey])

  useEffect(() => {
    if (!draft.dirty) return
    const save = () => {
      if (pending.current !== save) return
      pending.current = null
      try {
        sessionStorage.setItem(fullKey, serialize(draft.value))
      } catch {
        // Preserve the in-memory draft when quota is exhausted.
      }
    }
    pending.current = save
    const timer = window.setTimeout(save, debounceMs)
    return () => window.clearTimeout(timer)
  }, [draft, fullKey, serialize, debounceMs])

  const update = useCallback((next: T | ((prev: T) => T)) => {
    setDraft((prev) => ({
      value: typeof next === "function" ? (next as (p: T) => T)(prev.value) : next,
      dirty: true,
    }))
  }, [])

  const reset = () => {
    pending.current = null
    try {
      sessionStorage.removeItem(fullKey)
    } catch {}
    setDraft({ value: initial(), dirty: false })
  }

  return [draft.value, update, reset]
}
