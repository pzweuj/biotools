"use client"

import { useEffect, useState } from "react"
import { useI18n } from "@/lib/i18n"
import { Button } from "@/components/ui/button"

export function usePagination<T>(rows: readonly T[], size = 50) {
  const [index, go] = useState(0)
  useEffect(() => go(0), [rows])
  const count = Math.ceil(rows.length / size)
  const page = Math.max(0, Math.min(index, count - 1))
  const offset = page * size
  return {
    items: rows.slice(offset, offset + size),
    offset,
    controls: count > 1 ? <Pagination page={page} count={count} go={go} /> : null,
  }
}

function Pagination({ page, count, go }: { page: number; count: number; go: (page: number) => void }) {
  const { locale } = useI18n()
  const zh = locale === "zh"
  return (
    <nav aria-label={zh ? "结果分页" : "Result pages"} className="flex flex-wrap items-center justify-end gap-2 text-sm">
      <Button type="button" size="sm" variant="outline" disabled={!page} onClick={() => go(page - 1)}>
        {zh ? "上一页" : "Previous"}
      </Button>
      <span role="status" className="tabular-nums">{page + 1} / {count}</span>
      <Button type="button" size="sm" variant="outline" disabled={page + 1 >= count} onClick={() => go(page + 1)}>
        {zh ? "下一页" : "Next"}
      </Button>
    </nav>
  )
}
