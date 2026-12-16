import React from "react";
import { Route, Routes } from "react-router-dom";
import Header from "./components/common/Header.jsx";
import TopHeader from "./components/common/TopHeader.jsx";
import Footer from "./components/common/Footer.jsx";
import FloatingVideoWidget from "./components/common/FloatingVideoWidget.jsx";
import MenuSidebar from "./components/common/MenuSidebar.jsx";
import CartSidebar from "./components/cart/CartSidebar.jsx";
import Home from "./pages/Home.jsx";
import SheetMask from "./pages/SheetMask.jsx";
import Shop from "./pages/Shop.jsx";
import ProductDetails from "./pages/ProductDetails.jsx";
import About from "./pages/About.jsx";
import Contact from "./pages/Contact.jsx";
import Cart from "./pages/Cart.jsx";
import Account from "./pages/Account.jsx";
import AuthCallback from "./pages/AuthCallback.jsx";
import { CartProvider } from "./context/CartContext.jsx";

export default function App() {
  return (
    <CartProvider>
      <TopHeader />
      <Header />
      <MenuSidebar />
      <CartSidebar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/skin-care" element={<SheetMask />} />
        <Route path="/sheet-mask" element={<SheetMask />} />
        <Route path="/sheetmask" element={<SheetMask />} />
        <Route path="/arrival" element={<SheetMask />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/product/:id" element={<ProductDetails />} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/account" element={<Account />} />
        <Route path="/auth/callback" element={<AuthCallback />} />
        <Route path="/account/callback" element={<AuthCallback />} />
      </Routes>
      <Footer />
      <FloatingVideoWidget />
    </CartProvider>
  );
}
