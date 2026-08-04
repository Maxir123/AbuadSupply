import React, { useEffect, useState } from "react";
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, CircularProgress, Typography, Card, CardContent, Divider, Tooltip } from "@mui/material";
import { AiOutlineEdit, AiOutlineDelete, AiOutlineEye } from "react-icons/ai";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import ProductTable from "./ProductTable";
import EditProductModal from "./ProductEditModal";
import FilterProducts from "./FilterProducts";
import SearchProducts from "./SearchProducts";
import ConfirmationModal from "./ConfirmationModal";
import CreateItemModal from "./CreateItemModal";

const SaleProductManager = ({
  isAdmin = false, vendorInfo, loading, sales, singleSale, vendors, brands,
  categories, subcategories, subSubcategories, fetchSalesThunk, fetchSingleThunk,
  updateSaleThunk, deleteSaleThunk, createSaleThunk, fetchBrandsThunk,
  fetchCategoriesThunk, fetchSubcategoriesThunk, fetchSubSubcategoriesThunk,
  fetchVendorsThunk
}) => {
  const d = useDispatch();
  const vid = vendorInfo?._id || null;

  const [f, setF] = useState({ main: "", sub: "", subsub: "", brand: "", search: "" });
  const [filtered, setFiltered] = useState([]);
  const [modals, setModals] = useState({ edit: false, view: false, del: false, create: false });
  const [selected, setSelected] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [updated, setUpdated] = useState({});
  const [newSale, setNewSale] = useState({ name: "", description: "", brand: "", mainCategory: "", subCategory: "", subSubCategory: "", originalPrice: "", discountPrice: "", stock: "", images: [], attributes: {}, variants: [], vendorId: "" });

  const refetch = () => d[isAdmin ? fetchSalesThunk() : fetchSalesThunk(vid)];

  useEffect(() => {
    if (isAdmin) { d(fetchSalesThunk()); d(fetchVendorsThunk()); } else if (vid) d(fetchSalesThunk(vid));
    d(fetchCategoriesThunk()); d(fetchBrandsThunk());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, vid]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (f.main) d(fetchSubcategoriesThunk(f.main)); }, [f.main, d]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (f.sub) d(fetchSubSubcategoriesThunk(f.sub)); }, [f.sub, d]);
  useEffect(() => {
    let res = [...sales];
    if (f.main) res = res.filter(s => s.mainCategory === f.main);
    if (f.sub) res = res.filter(s => s.subCategory === f.sub);
    if (f.subsub) res = res.filter(s => s.subSubCategory === f.subsub);
    if (f.brand) res = res.filter(s => s.brand === f.brand);
    if (f.search) { const q = f.search.toLowerCase(); res = res.filter(s => s.name.toLowerCase().includes(q) || s._id.includes(q)); }
    setFiltered(res);
  }, [f, sales]);

  const handleAction = async (action, payload, successMsg) => {
    const res = await d(action(payload));
    if (res.type.includes("fulfilled")) { toast.success(successMsg); refetch(); return true; }
    toast.error("Failed"); return false;
  };

  const cols = [
    { field: "id", headerName: "ID", minWidth: 150, flex: 1, renderCell: ({ row: { id } }) => `...${id.slice(-4)}` },
    { field: "name", headerName: "Name", minWidth: 180, flex: 1.4 },
    { field: "brand", headerName: "Brand", minWidth: 130, flex: 0.6 },
    { field: "discountPrice", headerName: "Sale Price", minWidth: 100, flex: 0.6, renderCell: ({ row: { discountPrice } }) => `US$ ${discountPrice}` },
    { field: "stock", headerName: "Stock", type: "number", minWidth: 80, flex: 0.5 },
    { field: "category", headerName: "Category", minWidth: 150, flex: 1, renderCell: ({ row: { mainCategory } }) => mainCategory?.charAt(0).toUpperCase() + mainCategory?.slice(1) },
    { field: "actions", headerName: "Actions", minWidth: 200, flex: 1, renderCell: (p) => (
      <div className="flex gap-2">
        <Tooltip title="Edit"><Button color="primary" onClick={() => { setSelected(p.row); setUpdated({ ...p.row, id: p.row._id }); setModals({ ...modals, edit: true }); }}><AiOutlineEdit /></Button></Tooltip>
        <Tooltip title="Delete"><Button color="error" onClick={() => { setDeleteId(p.row.id); setModals({ ...modals, del: true }); }}><AiOutlineDelete /></Button></Tooltip>
        <Tooltip title="View"><Button color="info" onClick={async () => { await d(fetchSingleThunk(p.row.id)); setModals({ ...modals, view: true }); }}><AiOutlineEye /></Button></Tooltip>
      </div>
    ) }
  ];

  const rows = filtered.map(s => ({ ...s, id: s._id }));

  return (
    <div className="w-full p-3 sm:p-4 md:p-6 lg:p-8 flex flex-col h-full min-h-[500px]">
      {loading ? <CircularProgress /> : (
        <>
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
            <h1 className="text-base sm:text-lg md:text-xl font-semibold text-gray-800">
              Sale Products
            </h1>
            {isAdmin && (
              <Button
                variant="contained"
                color="primary"
                size="small"
                onClick={() => setModals({ ...modals, create: true })}
                sx={{
                  fontSize: { xs: '0.75rem', sm: '0.875rem' },
                  padding: { xs: '4px 12px', sm: '6px 16px' },
                }}
              >
                Create
              </Button>
            )}
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-2 sm:p-3 md:p-4 mb-3">
            <FilterProducts
              mainCategory={f.main} subCategory={f.sub} subSubCategory={f.subsub} selectedBrand={f.brand}
              categories={categories} subcategories={subcategories} subSubcategories={subSubcategories} brands={brands}
              handleFilterReset={() => setF({ main: "", sub: "", subsub: "", brand: "", search: "" })}
              handleCategoryChange={e => setF({ ...f, main: e.target.value })}
              handleSubCategoryChange={e => setF({ ...f, sub: e.target.value })}
              handleSubSubCategoryChange={e => setF({ ...f, subsub: e.target.value })}
              handleBrandChange={e => setF({ ...f, brand: e.target.value })}
            />
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-2 sm:p-3 md:p-4 mb-3">
            <SearchProducts searchQuery={f.search} handleSearchChange={e => setF({ ...f, search: e.target.value })} />
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-2 sm:p-3 md:p-4 flex-1 min-h-0 flex flex-col">
            <ProductTable rows={rows} columns={cols} />
          </div>

          <EditProductModal
            open={modals.edit} onClose={() => setModals({ ...modals, edit: false })}
            data={updated} onInputChange={e => setUpdated({ ...updated, [e.target.name]: e.target.value })}
            onSave={() => handleAction(updateSaleThunk, { saleId: updated.id, saleData: updated }, "Sale updated!") && setModals({ ...modals, edit: false })}
            selectedBrand={f.brand} mainCategory={f.main} subCategory={f.sub} subSubCategory={f.subsub}
            handleBrandChange={e => setF({ ...f, brand: e.target.value })}
            handleCategoryChange={e => setF({ ...f, main: e.target.value })}
            handleSubCategoryChange={e => setF({ ...f, sub: e.target.value })}
            handleSubSubCategoryChange={e => setF({ ...f, subsub: e.target.value })}
            brands={brands} categories={categories} subcategories={subcategories} subSubcategories={subSubcategories}
          />

          <CreateItemModal
            open={modals.create} onClose={() => setModals({ ...modals, create: false })}
            newItem={newSale} onInputChange={e => setNewSale({ ...newSale, [e.target.name]: e.target.value })}
            onAttributeChange={e => setNewSale({ ...newSale, attributes: { ...newSale.attributes, [e.target.name]: e.target.value } })}
            onVariantChange={(index, field, value) => {
              const newVariants = [...newSale.variants];
              newVariants[index] = { ...newVariants[index], [field]: value };
              setNewSale({ ...newSale, variants: newVariants });
            }}
            onAddVariant={() => setNewSale({ ...newSale, variants: [...newSale.variants, { size: "", color: "", colorHex: "#000000", amount: "", quantity: 0 }] })}
            onRemoveVariant={(index) => setNewSale({ ...newSale, variants: newSale.variants.filter((_, i) => i !== index) })}
            onSave={() => { const fd = new FormData(); Object.entries(newSale).forEach(([k, v]) => { if (k === "images") v.forEach(f => fd.append("images", f)); else if (k === "attributes" || k === "variants") fd.append(k, JSON.stringify(v)); else fd.append(k, v); }); handleAction(createSaleThunk, fd, "Created!") && setModals({ ...modals, create: false }); }}
            selectedBrand={f.brand} vendors={vendors} categories={categories} subcategories={subcategories}
            subSubcategories={subSubcategories} brands={brands}
            handleCategoryChange={e => setF({ ...f, main: e.target.value })}
            handleSubCategoryChange={e => setF({ ...f, sub: e.target.value })}
            handleSubSubCategoryChange={e => setF({ ...f, subsub: e.target.value })}
            handleBrandChange={e => setF({ ...f, brand: e.target.value })}
            handleFileChange={e => {
              const files = Array.from(e.target.files);
              if (files.length > 5) {
                toast.error("You can upload up to 5 images");
              } else {
                setNewSale({ ...newSale, images: files });
              }
            }}
            isSale
          />

          {/* View Dialog – improved with solid background and responsive width */}
          <Dialog
            open={modals.view}
            onClose={() => setModals({ ...modals, view: false })}
            fullWidth
            PaperProps={{
              sx: {
                bgcolor: 'background.paper',
                borderRadius: 2,
                m: 1,
                width: { xs: '95%', sm: '80%', md: '600px' },
                maxWidth: '100%',
              },
            }}
          >
            <DialogTitle sx={{ fontSize: { xs: '1rem', sm: '1.25rem' }, fontWeight: 600, p: { xs: 2, sm: 3 }, pb: 0 }}>
              Sale Details
            </DialogTitle>
            <DialogContent sx={{ p: { xs: 2, sm: 3 }, pt: 1 }}>
              {!singleSale ? <CircularProgress /> : (
                <Card sx={{ boxShadow: 'none', bgcolor: 'transparent' }}>
                  <CardContent sx={{ p: 0 }}>
                    <Typography variant="h6" sx={{ fontSize: { xs: '1rem', sm: '1.25rem' }, fontWeight: 600 }}>
                      {singleSale.name}
                    </Typography>
                    <Divider sx={{ my: 1.5 }} />
                    <Typography variant="body2" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                      <strong>Brand:</strong> {singleSale.brand}
                    </Typography>
                    <Typography variant="body2" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                      <strong>Category:</strong> {singleSale.mainCategory}
                    </Typography>
                    <Typography variant="body2" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                      <strong>Price:</strong> ${singleSale.discountPrice}
                    </Typography>
                    <Typography variant="body2" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                      <strong>Stock:</strong> {singleSale.stock}
                    </Typography>
                  </CardContent>
                </Card>
              )}
            </DialogContent>
            <DialogActions sx={{ p: { xs: 1.5, sm: 2 }, pt: 0 }}>
              <Button
                onClick={() => setModals({ ...modals, view: false })}
                sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
              >
                Close
              </Button>
            </DialogActions>
          </Dialog>

          <ConfirmationModal
            open={modals.del} onClose={() => setModals({ ...modals, del: false })}
            onConfirm={async () => { if (await handleAction(deleteSaleThunk, deleteId, "Deleted!")) setModals({ ...modals, del: false }); }}
            title="Delete Sale" message="Are you sure?"
          />
        </>
      )}
    </div>
  );
};

export default SaleProductManager;