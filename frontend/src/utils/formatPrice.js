// src/utils/formatPrice.js
export default function formatPrice(num){
  if (num == null) return '₹0';
  // show no decimal places for service marketplace
  return '₹' + Number(num).toLocaleString('en-IN', { maximumFractionDigits: 0 });
}
