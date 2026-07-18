import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import axiosInstance from "@/utils/axiosInstance";
import { useSelector } from "react-redux";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { TrendingUp, Package, Store, Calendar, CreditCard } from "lucide-react";

const BoostRevenueModal = ({ isOpen, onClose }) => {
  const [boosts, setBoosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const { adminInfo } = useSelector((state) => state.admin);

  useEffect(() => {
    if (isOpen) {
      fetchBoosts();
    }
  }, [isOpen]);

  const fetchBoosts = async () => {
    try {
      setLoading(true);
      const { data } = await axiosInstance.get("/api/boosts");
      setBoosts(data.boosts || []);
    } catch (error) {
      console.error("Error fetching boosts:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatNaira = (amount) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
    }).format(amount || 0);
  };

  // Filter only paid boosts for revenue calculation (Paystack)
  const paidBoosts = boosts.filter(b => b.paidWith === 'paystack');
  const totalRevenue = paidBoosts.reduce((sum, b) => sum + (b.pricePaid || 0), 0);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[800px] max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <TrendingUp className="h-5 w-5 text-blue-500" />
            Boost Revenue Breakdown
          </DialogTitle>
          <DialogDescription>
            Detailed information about revenue generated from vendor product boosts.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 flex flex-col justify-center">
            <p className="text-sm text-blue-600 font-medium">Total Boost Revenue</p>
            <p className="text-2xl font-bold text-blue-900">{formatNaira(totalRevenue)}</p>
          </div>
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 flex flex-col justify-center">
            <p className="text-sm text-gray-500 font-medium">Total Boosts Active</p>
            <p className="text-2xl font-bold text-gray-900">
              {boosts.filter(b => b.status === 'active').length}
            </p>
          </div>
          <div className="bg-gray-50 p-4 rounded-lg border border-gray-200 flex flex-col justify-center">
            <p className="text-sm text-gray-500 font-medium">Total Boosts Purchased</p>
            <p className="text-2xl font-bold text-gray-900">{boosts.length}</p>
          </div>
        </div>

        <ScrollArea className="flex-1 -mx-4 px-4">
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            </div>
          ) : boosts.length === 0 ? (
            <div className="text-center py-12 text-gray-500 flex flex-col items-center">
              <Package className="h-12 w-12 text-gray-300 mb-3" />
              <p>No product boosts have been purchased yet.</p>
            </div>
          ) : (
            <div className="rounded-md border overflow-hidden">
              <Table>
                <TableHeader className="bg-gray-50">
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Vendor</TableHead>
                    <TableHead>Tier & Payment</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Expires</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {boosts.map((boost) => (
                    <TableRow key={boost._id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <Package className="h-4 w-4 text-gray-400" />
                          <span className="truncate max-w-[150px]" title={boost.productId?.name || "Unknown Product"}>
                            {boost.productId?.name || "Unknown Product"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Store className="h-4 w-4 text-gray-400" />
                          <span className="truncate max-w-[120px]" title={boost.vendorId?.name || "Unknown Vendor"}>
                            {boost.vendorId?.name || "Unknown Vendor"}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <Badge variant="outline" className="w-fit capitalize">
                            {boost.tier}
                          </Badge>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <CreditCard className="h-3 w-3" />
                            <span className="capitalize">{boost.paidWith?.replace('_', ' ')}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="font-semibold">
                        {boost.paidWith === 'promo_credit' ? (
                          <span className="text-gray-400 line-through">{formatNaira(boost.pricePaid)}</span>
                        ) : (
                          <span className="text-green-600">{formatNaira(boost.pricePaid)}</span>
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-gray-500">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {format(new Date(boost.expiresAt), "MMM dd, yyyy")}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge 
                          variant={
                            boost.status === 'active' ? 'default' : 
                            boost.status === 'expired' ? 'secondary' : 'destructive'
                          }
                          className={boost.status === 'active' ? 'bg-blue-100 text-blue-700 hover:bg-blue-100' : ''}
                        >
                          {boost.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};

export default BoostRevenueModal;
