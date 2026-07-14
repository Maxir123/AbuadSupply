import React from "react";
import { DataGrid } from "@mui/x-data-grid";

const ProductTable = ({ rows, columns }) => (
  <div style={{ height: "calc(100vh - 100px)", width: "100%" }}>
    <DataGrid
      rows={rows}
      columns={columns}
      rowHeight={32}
      pageSizeOptions={[5, 10]}
      sx={{
        "& .MuiDataGrid-columnHeaders": { backgroundColor: "#e0e0e0" },
        "& .MuiDataGrid-columnHeaderTitle": { fontWeight: 600, fontSize: "0.7rem" },
        "& .MuiDataGrid-cell": { fontSize: "0.65rem", padding: "0 2px" },
        "& .MuiDataGrid-row": { minHeight: "32px !important" },
      }}
    />
  </div>
);

export default ProductTable;