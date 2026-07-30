import React from "react";
import { DataGrid } from "@mui/x-data-grid";

const ProductTable = ({ rows, columns }) => (
  <div className="flex-1 min-h-0 w-full h-full relative" style={{ minHeight: "400px" }}>
    <DataGrid
      className="absolute inset-0"
      rows={rows}
      columns={columns}
      rowHeight={32} // fallback, but overridden by sx
      pageSizeOptions={[5, 10]}
      sx={{
        backgroundColor: '#ffffff', // solid white background
        '& .MuiDataGrid-columnHeaders': {
          backgroundColor: '#f5f5f5',
          fontSize: {
            xs: '0.7rem',
            sm: '0.75rem',
            md: '0.85rem',
          },
        },
        '& .MuiDataGrid-columnHeaderTitle': {
          fontWeight: 600,
        },
        '& .MuiDataGrid-cell': {
          fontSize: {
            xs: '0.65rem',
            sm: '0.7rem',
            md: '0.8rem',
          },
          padding: {
            xs: '0 4px',
            sm: '0 6px',
            md: '0 8px',
          },
        },
        '& .MuiDataGrid-row': {
          minHeight: {
            xs: '32px !important',
            sm: '36px !important',
            md: '40px !important',
          },
        },
        '& .MuiDataGrid-virtualScroller': {
          backgroundColor: '#ffffff',
        },
      }}
    />
  </div>
);

export default ProductTable;