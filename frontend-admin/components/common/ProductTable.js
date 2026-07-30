import React from "react";
import { DataGrid } from "@mui/x-data-grid";

const ProductTable = ({ rows, columns }) => {
  return (
    <div className="flex-1 min-h-0 w-full h-full relative" style={{ minHeight: "400px" }}>
      <DataGrid
        className="absolute inset-0"
        rows={rows}
        columns={columns}
        rowHeight={32}
        pageSizeOptions={[5, 10]}
        sx={{
          "& .MuiDataGrid-columnHeaders": {
            backgroundColor: "#e0e0e0",
          },
          "& .MuiDataGrid-columnHeaderTitle": {
            fontWeight: "600",
            fontSize: "0.65rem",
          },
          "& .MuiDataGrid-cell": {
            fontSize: "0.6rem",
            padding: "0 2px",
          },
          "& .MuiDataGrid-row": {
            minHeight: "32px !important",
          },
        }}
      />
    </div>
  );
};

export default ProductTable;