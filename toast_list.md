### frontend\src\components\cart\SingleCartCard.js
- 25: toast.error(`Only ${data.stock} left!`);

### frontend\src\components\common\ReportModal.js
- 22: toast.error('Please log in');
- 34: toast.success(`Report submitted.`);
- 38: toast.error(error.response?.data?.message || 'Failed');

### frontend\src\components\common\SaleProductManager.js
- 54: if (res.type.includes("fulfilled")) { toast.success(successMsg); refetch(); return true; }
- 55: toast.error("Failed"); return false;

### frontend\src\components\product\MinimalProductCard.js
- 85: toast.info("Already in cart");
- 89: toast.error("Out of stock");
- 95: toast.success("Added to cart");
- 97: toast.error("Failed to add");
- 107: toast.success(!isWishlisted ? "Added to wishlist" : "Removed from wishlist");

### frontend\src\components\product\ProductCard.js
- 139: toast.info("Item already in cart");
- 143: toast.error(`Only ${stock} item(s) in stock`);
- 149: toast.success(`Added ${quantity} item(s) to cart`);
- 152: toast.error("Failed to add item");
- 164: else toast.error(`Only ${stock} available`);

### frontend\src\components\signin\Signin.js
- 36: toast.success(result.payload.message || "Login successful!");
- 39: toast.error(result.payload || "Login failed");

### frontend\src\components\signup\SignUp.js
- 25: toast.error(error);
- 36: toast.error('All fields must be filled');
- 55: toast.success('Registration successful!');

### frontend\src\components\user\Address.js
- 56: if (!hostelName || !roomNumber || !phoneNumber) return toast.error("Fill all campus fields");
- 59: if (!country || !state || !city || !street) return toast.error("Fill all external fields");
- 64: if (result.type === "user/addUserAddress/fulfilled") { toast.success(result.payload.message); setOpen(false); resetForm(); }
- 65: else if (result.type === "user/addUserAddress/rejected") toast.error(result.payload);
- 73: if (result.type === "user/deleteUserAddress/fulfilled") toast.success(result.payload.message);
- 74: else toast.error(result.payload);
- 83: toast.success("Address set for checkout!");

### frontend\src\components\user\ChangePassword.js
- 23: if (newPassword !== confirmPassword) return toast.error("Passwords don't match!");
- 24: if (newPassword.length < 8) return toast.error("Minimum 8 characters.");
- 29: toast.success(result.payload?.message || "Password updated!");
- 32: toast.error(result.payload || "Failed to update.");
- 34: } catch { toast.error("Unexpected error."); } finally { setIsSubmitting(false); }

### frontend\src\components\user\layout\ProfileSideBar.js
- 125: toast.success('Logged out successfully');
- 128: toast.error('Failed to log out. Please try again.');

### frontend\src\components\user\OrderDetails.js
- 104: if (successMessage) toast.success(successMessage);
- 105: if (error) toast.error(error);

### frontend\src\components\user\PaymentMethod.js
- 26: toast.success(res.payload.message);
- 29: } else toast.error(res.payload);

### frontend\src\components\user\profile\ProfileContent.js
- 40: toast.error("User not found.");
- 53: toast.success("Profile updated successfully!");
- 55: toast.error(result.payload || "Failed to update profile");
- 58: toast.error(error.message || "Something went wrong");
- 65: toast.error("Please fill all password fields");
- 69: toast.error("Passwords do not match");
- 81: toast.success("Password updated successfully!");
- 86: toast.error(result.payload || "Failed to update password");
- 89: toast.error(error.message || "Something went wrong");
- 95: if (!file) return toast.error("No file selected.");
- 96: if (!userInfo?._id) return toast.error("User not found.");
- 100: toast.success("Avatar updated successfully!");
- 102: toast.error(result.payload || "Failed to update avatar");
- 105: toast.error(error.message || "Something went wrong");

### frontend\src\components\user\referrals.js
- 19: toast.error(err.response?.data?.message || err.message || 'Failed to load');
- 35: toast.success('Code copied!');
- 41: toast.success('Link copied!');

### frontend\src\components\vendor\AllCoupons.js
- 150: toast.success(editMode ? "Coupon updated!" : "Coupon created!");
- 155: toast.error("Operation failed.");
- 178: toast.success("Deleted.");
- 181: toast.error("Delete failed.");
- 194: toast.success("Status updated.");
- 197: toast.error("Status update failed.");

### frontend\src\components\vendor\AllOrdersTable.js
- 104: toast.success(result.payload?.message || "Order status updated");
- 107: toast.error(result.payload?.message || "Failed to update order status");
- 110: toast.error("An error occurred while updating the order status.");
- 126: toast.success("Order deleted!");
- 129: toast.error(result.payload?.message || "Failed to delete order.");
- 132: toast.error("An error occurred while deleting the order.");

### frontend\src\components\vendor\AllProducts.js
- 155: return toast.error(
- 175: toast.success("Product updated successfully!");
- 179: toast.error("Failed to update the product.");
- 183: toast.error("An unexpected error occurred.");
- 191: toast.success("Product deleted successfully!");
- 194: toast.error(result.payload || "Product deletion failed");
- 197: toast.error("An error occurred while deleting the product");

### frontend\src\components\vendor\AllSaleProducts.js
- 167: toast.success("Sale product updated!");
- 171: toast.error("Failed to update sale product");
- 183: toast.success("Sale product deleted!");
- 186: toast.error("Failed to delete.");

### frontend\src\components\vendor\CreateFlashSale.js
- 147: toast.error("You can upload up to 10 images");
- 194: toast.error("Please fill all required fields correctly.");
- 225: toast.success("Sale created successfully!");
- 228: toast.error(result.payload || "Sale creation failed.");
- 232: toast.error("An error occurred while creating the sale.");

### frontend\src\components\vendor\CreateProduct.js
- 144: toast.error("You can upload up to 10 images");
- 204: toast.success("Product created!");
- 207: toast.error(result.payload?.message || "Creation failed");
- 210: toast.error("Unexpected error");
- 220: toast.error("Logo must be < 2MB");
- 230: toast.error("Brand name required");
- 236: toast.success("Brand created");
- 241: toast.error(err || "Failed to create brand");

### frontend\src\components\vendor\layout\DashboardHeader.js
- 88: toast.success("Logged out!");
- 89: } catch { toast.error("An error occurred."); }

### frontend\src\components\vendor\layout\DashboardSideBar.js
- 96: toast.success("Logged out!");
- 97: } catch { toast.error("Unexpected error."); }

### frontend\src\components\vendor\ProductBoostModal.js
- 33: toast.error('Failed to load boost tiers');
- 53: toast.error(error.response?.data?.message || 'Failed to initiate payment');
- 66: toast.success('Boost activated successfully using Promo Credit!');
- 70: toast.error(error.response?.data?.message || 'Failed to use promo credit');

### frontend\src\components\vendor\VendorBankInfo.js
- 101: toast.success("Bank info saved!");
- 104: toast.error(result.payload?.message || "Update failed.");
- 107: toast.error("Unexpected error.");

### frontend\src\components\vendor\VendorInboxMessages.js
- 147: toast.info(`${senderName}: ${text}`);
- 261: toast.error("Could not send message");

### frontend\src\components\vendor\VendorLogin.js
- 33: toast.info("Your application is still under review. We'll notify you once approved.");
- 38: toast.error("Your vendor application was not approved. Please contact support.");
- 49: toast.success(result.payload.message || "Welcome back!");
- 52: toast.error(result.payload || "Login failed. Check your credentials.");
- 56: toast.error("Something went wrong. Please try again.");

### frontend\src\components\vendor\VendorRegister.js
- 78: .catch(() => toast.error("Could not load bank list"));
- 95: toast.success("Account verified!");
- 100: toast.error(err.response?.data?.error || "Invalid account number");
- 116: toast.error("Only JPG, PNG, WEBP, or PDF.");
- 120: toast.error("Max 5MB.");
- 148: toast.error("Please sign in first.");
- 156: toast.error("Please verify your email address in your profile before applying.");
- 161: toast.error("Student ID required.");
- 165: toast.error("Government ID required.");
- 206: toast.error(applyRes.data.error || "Registration failed.");
- 210: toast.error(error.response?.data?.message || "Something went wrong.");

### frontend\src\components\vendor\VendorSettings.js
- 87: toast.success('Vendor information updated successfully!');
- 92: toast.error(error.message || 'Something went wrong.');

### frontend\src\components\vendor\VendorWithdraw.js
- 54: toast.error("Enter a valid amount.");
- 59: toast.error(`Insufficient balance: ${formatNaira(withdrawableBalance)}`);
- 64: toast.error("Add your bank details first.");
- 72: toast.success("Withdrawal request submitted!");
- 75: toast.error(error || "Something went wrong.");

### frontend\src\components\wishlist\WishList.js
- 21: toast.error("Item already in cart!");
- 27: toast.error("Product stock limited!");
- 31: toast.success("Item added to cart!");

### frontend\src\pages\checkout\place-order.js
- 159: toast.success("Order placed successfully!");
- 165: toast.error(`Order failed: ${errMsg}`);
- 173: toast.error("User email not found. Please log in again.");
- 199: toast.info("Verifying payment...");
- 205: toast.success("Payment successful! Redirecting...");
- 208: toast.warning("Payment logged, but verification delayed. It will be confirmed shortly.");
- 217: toast.info("Payment cancelled. Your order has been cancelled.");
- 220: toast.warning("Payment cancelled, but order cancellation failed.");
- 228: toast.error(`Order creation failed before payment: ${errMsg}`);
- 235: toast.error("Please log in to place order.");
- 241: toast.error("Please provide a shipping address.");
- 247: toast.error("Please select a payment method.");
- 253: toast.error("Your cart is empty.");
- 269: toast.error(`Invalid payment method: "${paymentMethod}".`);
- 276: toast.error("Product stock limited!");

### frontend\src\pages\checkout\shipping-address.js
- 198: toast.error("Please fill in all campus delivery fields.");
- 202: toast.error("Please enter a valid Nigerian phone number.");
- 220: toast.error("Please select or add a shipping address.");
- 443: toast.info("Please sign in to add a shipping address.");
- 788: toast.error("Please fill all the fields!");
- 802: toast.success(result.payload?.message || "Address added");
- 813: toast.error(result.payload || "Failed to add address");

### frontend\src\pages\support.js
- 45: toast.error('Please enter your email first.');
- 134: toast.success('Ticket submitted! We’ll respond shortly.');
- 137: toast.error('Failed to submit. Try again later.');

### frontend\src\pages\user\forgot-password.js
- 15: toast.error("Please enter your email.");
- 32: toast.success("Password reset link sent to your email.");
- 35: toast.error(data.error || "Something went wrong.");
- 39: toast.error("Failed to send email.");

### frontend\src\pages\user\notifications.js
- 49: toast.error('Could not load notifications');
- 72: toast.success('All marked as read');
- 74: toast.error('Failed to mark all as read');

### frontend\src\pages\vendor\analytics.js
- 72: toast.error('Failed to load analytics');

### frontend\src\pages\vendor\dashboard.js
- 16: toast.error("Session could not be loaded. Please log in again.");

### frontend\src\pages\vendor\disputes.js
- 37: toast.error('Failed to load disputes');
- 53: toast.success('Response submitted successfully');
- 58: toast.error(error.response?.data?.message || 'Failed to submit response');

### frontend\src\pages\vendor\forgot-password.js
- 18: toast.error("Please enter your email.");
- 27: toast.success("Password reset link sent to your email.");
- 30: toast.error(result.payload || "Something went wrong.");
- 34: toast.error("Failed to send reset email.");

### frontend\src\pages\vendor\products.js
- 21: toast.success("Boost payment verified and activated successfully!");
- 30: toast.error("Could not verify boost payment automatically.");

### frontend\src\pages\vendor\promotions.js
- 21: toast.success("Boost payment verified and activated successfully!");
- 29: toast.error("Could not verify boost payment automatically.");

### frontend\src\pages\vendor\subscription.js
- 64: toast.success(`? Subscription activated: ${planSlug?.toUpperCase() || ""}`, { toastId: "sub-success" });
- 66: toast.error(message || "Subscription activation failed", { toastId: "sub-error" });
- 112: toast.error(err?.response?.data?.error || "Failed to initiate payment");
- 127: toast.success(`Downgrade to ${planSlug.toUpperCase()} scheduled at period end`);
- 130: toast.error(err?.response?.data?.error || "Failed to schedule downgrade");
- 140: toast.success("Auto-renewal cancelled");
- 143: toast.error(err?.response?.data?.error || "Failed to cancel");

### frontend-admin\components\admin\AllCouponsTable.js
- 72: toast.success("Status updated");
- 75: toast.error("Failed to update status");
- 106: toast.success("Coupon updated");
- 110: toast.error("Update failed");
- 117: toast.error("Please fill all required fields");
- 128: toast.success("Coupon created");
- 133: toast.error("Creation failed");
- 146: toast.success("Coupon deleted");
- 149: toast.error("Delete failed");

### frontend-admin\components\admin\AllCustomersTable.js
- 108: toast.success(result.payload?.message || "User updated");
- 112: toast.error("User update failed");
- 126: toast.success("User deleted");
- 130: toast.error("Delete failed");
- 187: <DropdownMenuItem onClick={() => toast.success("Password reset email sent")} className="text-xs sm:text-sm py-2 cursor-pointer">
- 190: <DropdownMenuItem onClick={() => toast.success("Account suspended")} className="text-xs sm:text-sm py-2 cursor-pointer text-orange-600 focus:bg-orange-50 focus:text-orange-600">
- 325: <DropdownMenuItem onClick={() => toast.success("Password reset email sent")} className="text-xs sm:text-sm py-2 cursor-pointer">
- 328: <DropdownMenuItem onClick={() => toast.success("Account suspended")} className="text-xs sm:text-sm py-2 cursor-pointer text-orange-600 focus:bg-orange-50 focus:text-orange-600">

### frontend-admin\components\admin\AllDisputesTable.js
- 51: toast.error('Failed to load disputes');
- 71: toast.success('Dispute resolved successfully');
- 75: toast.error(error.response?.data?.message || 'Failed to resolve dispute');

### frontend-admin\components\admin\AllOrdersTable.js
- 84: toast.success(result.payload?.message || "Order status updated");
- 87: toast.error(result.payload?.message || "Failed to update order status");
- 90: toast.error("An error occurred while updating the order status.");
- 104: toast.success("Order deleted!");
- 107: toast.error("Failed to delete order.");
- 111: toast.error("An error occurred while deleting the order.");
- 120: toast.error("Failed to fetch order details.");
- 134: toast.success("Order updated successfully!");
- 138: toast.error("Failed to update the order.");
- 141: toast.error("An unexpected error occurred.");
- 150: toast.error("Failed to fetch order details.");
- 164: toast.success("Suborder status updated successfully!");
- 168: toast.error("Failed to update suborder status.");
- 171: toast.error("An unexpected error occurred.");

### frontend-admin\components\admin\AllProductsTable.js
- 181: return toast.error("Please select both sub-category and sub-sub-category.");
- 197: toast.success("Product updated!");
- 201: toast.error("Update failed.");
- 204: toast.error("An error occurred.");
- 216: toast.success("Product deleted!");
- 219: toast.error("Deletion failed.");
- 222: toast.error("An error occurred.");
- 264: toast.success("Product created!");
- 268: toast.error("Creation failed.");
- 271: toast.error("An error occurred.");

### frontend-admin\components\admin\AllReportsTable.js
- 95: toast.success(`Report marked as ${pendingStatus}.`);
- 99: toast.error(err.response?.data?.message || "Action failed.");

### frontend-admin\components\admin\AllReviewsTable.js
- 22: toast.error('Failed to load reviews');
- 39: toast.success(`Review ${action}d successfully`);
- 42: toast.error('Failed to update review status');
- 53: toast.success('Review deleted successfully');
- 56: toast.error('Failed to delete review');

### frontend-admin\components\admin\AllSaleProductsTable.js
- 177: toast.error("Please select both sub-category and sub-sub-category.");
- 194: toast.success("Sale updated!");
- 198: toast.error("Update failed.");
- 201: toast.error("An error occurred.");
- 213: toast.success("Sale deleted!");
- 216: toast.error("Deletion failed.");
- 219: toast.error("An error occurred.");
- 261: toast.success("Sale created!");
- 265: toast.error("Creation failed.");
- 268: toast.error("An error occurred.");

### frontend-admin\components\admin\AllVendorApplicationsTable.js
- 129: toast.success('Vendor approved!');
- 171: toast.error('Operation failed.');
- 178: toast.error('Please provide a reason.');
- 184: toast.success('Vendor rejected.');
- 188: toast.error('Failed to reject vendor.');
- 195: toast.error('Please provide a note.');
- 201: toast.success('Request sent.');
- 205: toast.error('Failed to send request.');
- 214: toast.success('Vendor updated.');
- 218: toast.error('Update failed.');
- 227: toast.success('Vendor application deleted.');
- 231: toast.error('Delete failed.');

### frontend-admin\components\admin\AllVendorsTable.js
- 135: toast.success(`Vendor ${isBlocked ? 'unblocked' : 'blocked'}!`);
- 143: toast.success('Vendor approved!');
- 189: toast.error('Operation failed.');
- 197: toast.error('Please provide a reason.');
- 203: toast.success('Vendor rejected.');
- 207: toast.error('Failed to reject vendor.');
- 215: toast.error('Please provide a note.');
- 221: toast.success('Request sent.');
- 225: toast.error('Failed to send request.');
- 235: toast.success('Vendor updated.');
- 239: toast.error('Update failed.');
- 249: toast.success('Vendor deleted.');
- 253: toast.error('Delete failed.');

### frontend-admin\components\admin\BankOverview.js
- 39: toast.success("Withdrawal approved and transfer initiated.");
- 42: toast.error(err || "Failed to approve withdrawal");
- 54: toast.success("Withdrawal rejected.");
- 57: toast.error(err || "Failed to reject withdrawal");

### frontend-admin\components\admin\CategoryTable.js
- 84: toast.success(`Category ${isEditMode ? 'updated' : 'created'} successfully!`);
- 87: toast.error(result.payload || 'Something went wrong.');
- 94: toast.success('Category deleted!');
- 96: toast.error(result.payload || 'Failed to delete.');

### frontend-admin\components\admin\layout\DashboardHeader.js
- 60: toast.success("Logged out");
- 62: toast.error("Logout failed");

### frontend-admin\components\admin\layout\DashboardSidebar.js
- 90: toast.success("You have logged out successfully!");
- 92: toast.error(error || "Failed to log out.");

### frontend-admin\components\admin\ManageAdmins.js
- 94: toast.success(message);
- 101: toast.error(error);
- 109: toast.error("Name and email are required");
- 116: toast.success(payload.message || "Admin created");
- 139: toast.success("Admin updated");
- 155: toast.success("Admin account deactivated");

### frontend-admin\components\admin\PlatformBankingInfo.js
- 53: toast.success(message);
- 60: toast.error(error);
- 82: toast.error("Bank name, account number, and account holder name are required");

### frontend-admin\components\admin\Settings\AdvancedSettings.js
- 59: toast.success("Advanced settings updated");
- 62: toast.error("Update failed");

### frontend-admin\components\admin\Settings\BoostSettings.js
- 33: if (successMessage) toast.success(successMessage);
- 34: if (error) toast.error(error);

### frontend-admin\components\admin\Settings\GeneralSettings.js
- 58: if (successMessage) toast.success(successMessage);
- 59: if (error) toast.error(error);
- 81: toast.error("Logo must be < 2MB");
- 85: toast.error("Only JPEG, PNG, WEBP allowed");

### frontend-admin\components\admin\Settings\NotificationSettings.js
- 51: toast.error("An error occurred");

### frontend-admin\components\admin\Settings\ProfileSettings.js
- 42: if (successMessage) toast.success(successMessage);
- 43: if (error) toast.error(error);
- 54: toast.error("Only JPEG, PNG, or WEBP images are allowed");
- 58: toast.error("Avatar must be less than 2MB");

### frontend-admin\components\admin\Settings\SecuritySettings.js
- 28: toast.error("All fields are required.");
- 32: toast.error("Passwords do not match.");
- 36: toast.error("New password must be at least 6 characters.");
- 43: toast.success("Password updated!");
- 50: toast.error(error || "Password update failed.");

### frontend-admin\components\admin\SubcategoryTable.js
- 92: toast.success(`Subcategory ${isEditMode ? 'updated' : 'created'} successfully!`);
- 95: toast.error(result.payload || 'Something went wrong.');
- 108: toast.success('Subcategory deleted!');
- 110: toast.error(result.payload || 'Failed to delete.');

### frontend-admin\components\admin\SubSubcategoryTable.js
- 102: toast.success(`Sub-subcategory ${isEditMode ? 'updated' : 'created'} successfully!`);
- 105: toast.error(result.payload || 'Something went wrong.');
- 112: toast.success('Sub-subcategory deleted!');
- 114: toast.error(result.payload || 'Failed to delete.');

### frontend-admin\components\common\CreateItemModal.js
- 44: toast.error("Brand logo must be less than 2MB");
- 56: toast.error("Brand name is required");
- 62: toast.success("Brand created successfully");
- 67: toast.error(err || "Failed to create brand");

### frontend-admin\pages\admin\boosts.js
- 29: toast.error('Failed to fetch boosts');
- 41: toast.success("Boost cancelled successfully!");
- 44: toast.error('Failed to cancel boost');

### frontend-admin\pages\admin\jobs.js
- 39: toast.error('Failed to fetch jobs');
- 74: toast.success("Job updated!");
- 77: toast.success("Job created!");
- 82: toast.error(error.response?.data?.message || "Error saving job");
- 92: toast.error('Failed to fetch applications');
- 99: toast.success("Status updated.");
- 102: toast.error('Error updating status');

### frontend-admin\pages\auth\forgot-password.js
- 14: if (!email) return toast.error("Please enter your email");
- 20: toast.success("Password reset email sent.");
- 23: toast.error(result.payload || "Something went wrong");

### frontend-admin\pages\auth\register.js
- 27: toast.success(adminInfo?.message || 'Admin registered successfully');
- 31: toast.error(error);
- 39: toast.error('All fields must be filled');

### frontend-admin\pages\inbox.js
- 314: toast.info(`${senderName}: ${text}`);
- 396: toast.error("Cannot send message: Receiver is unavailable");
- 421: toast.error("Could not send message");
- 474: toast.error("Could not start conversation. Please try again.");

### frontend-admin\pages\jobs.js
- 37: toast.success('Job updated');
- 40: toast.success('Job created');
- 44: toast.error(err.response?.data?.message || 'Failed to save job');
- 180: toast.error('Failed to load jobs');
- 192: toast.success('Job deleted');
- 195: toast.error('Failed to delete job');

### frontend-admin\pages\services\create.js
- 50: toast.error(error);
- 75: toast.error('Please upload an image for the service');

### frontend-admin\pages\services\index.js
- 42: toast.error(error);

### frontend-admin\pages\subscriptions.js
- 57: toast.error("Failed to load subscription data");
- 70: toast.success("Plan updated");
- 74: toast.error(err?.response?.data?.error || "Failed to update plan");
- 90: toast.success("Subscription updated");
- 94: toast.error(err?.response?.data?.error || "Failed to update subscription");
- 104: toast.success("Vendor downgraded to FREE");
- 107: toast.error(err?.response?.data?.error || "Failed");
- 115: toast.success("Subscription suspended");
- 118: toast.error(err?.response?.data?.error || "Failed");

### frontend-admin\redux\slices\adminServiceSlice.js
- 115: toast.success('Service created successfully');
- 120: toast.error(action.payload || 'Error creating service');
- 132: toast.success('Service updated successfully');
- 137: toast.error(action.payload || 'Error updating service');
- 147: toast.success('Service deleted successfully');
- 152: toast.error(action.payload || 'Error deleting service');

### frontend-admin\redux\slices\deliverySlice.js
- 111: toast.success('Delivery person created successfully');
- 116: toast.error(action.payload || 'Error creating delivery person');
- 128: toast.success('Delivery person updated successfully');
- 133: toast.error(action.payload || 'Error updating delivery person');
- 143: toast.success('Delivery person removed successfully');
- 148: toast.error(action.payload || 'Error deleting delivery person');


