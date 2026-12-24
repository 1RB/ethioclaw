import type { PanelBlock } from "~/server/api/routers/trustclaw/agent/tools/panel-save.schema";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table";

type TableBlockProps = Omit<Extract<PanelBlock, { type: "table" }>, "type">;

/** The Table primitive scrolls sideways inside its own wrapper. */
export function TableBlock({ columns, rows }: TableBlockProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          {columns.map((column, i) => (
            <TableHead
              key={`${i}-${column}`}
              scope="col"
              className="text-muted-foreground h-9 font-normal first:pl-0 last:pr-0"
            >
              {column}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.length === 0 && (
          <TableRow className="hover:bg-transparent">
            <TableCell
              colSpan={columns.length}
              className="text-muted-foreground pl-0"
            >
              No rows yet
            </TableCell>
          </TableRow>
        )}
        {rows.map((row, rowIndex) => (
          <TableRow key={rowIndex} className="hover:bg-transparent">
            {columns.map((_, i) => (
              <TableCell
                key={i}
                className="max-w-56 min-w-20 align-top break-words whitespace-normal tabular-nums first:pl-0 last:pr-0"
              >
                {row[i]}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
