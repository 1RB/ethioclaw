"use client";

import { useState } from "react";
import moment from "moment";
import type { RouterOutputs } from "~/clients/trpc";
import { Button } from "~/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";
import { formatCount } from "./format-count";

const COLLAPSED_DAYS = 7;

interface UsageDailyTableProps {
  daily: RouterOutputs["trustclaw"]["getUsage"]["daily"];
}

export function UsageDailyTable({ daily }: UsageDailyTableProps) {
  const [expanded, setExpanded] = useState(false);
  const newestFirst = [...daily].reverse();
  const rows = expanded ? newestFirst : newestFirst.slice(0, COLLAPSED_DAYS);

  return (
    <div className="mt-6">
      <Table className="tabular-nums">
        <TableHeader>
          <TableRow>
            <TableHead className="pl-0">Day</TableHead>
            <TableHead className="text-right">Messages</TableHead>
            <TableHead className="hidden text-right @xl:table-cell">
              Tool calls
            </TableHead>
            <TableHead className="hidden text-right @xl:table-cell">
              Input
            </TableHead>
            <TableHead className="hidden text-right @xl:table-cell">
              Output
            </TableHead>
            <TableHead className="pr-0 text-right">All tokens</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((day) => (
            <TableRow key={day.date}>
              <TableCell className="pl-0">
                {moment(day.date).format("MMM D")}
              </TableCell>
              <TableCell className="text-right">
                {formatCount(day.messages)}
              </TableCell>
              <TableCell className="hidden text-right @xl:table-cell">
                {formatCount(day.toolCalls)}
              </TableCell>
              <TableCell className="text-muted-foreground hidden text-right @xl:table-cell">
                {formatCount(day.inputTokens)}
              </TableCell>
              <TableCell className="text-muted-foreground hidden text-right @xl:table-cell">
                {formatCount(day.outputTokens)}
              </TableCell>
              <TableCell className="pr-0 text-right font-medium">
                {formatCount(day.totalTokens)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {daily.length > COLLAPSED_DAYS && (
        <Button
          variant="ghost"
          className="-mx-4 mt-2 h-11 pointer-fine:h-9"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? "Show fewer days" : `Show all ${daily.length} days`}
        </Button>
      )}
    </div>
  );
}
