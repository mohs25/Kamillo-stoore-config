const apiErrorMap = {
  'Authentication token is required': 'messages.loginFailed',
  'Invalid or expired authentication token': 'messages.loginFailed',
  'Invalid username or password': 'messages.loginFailed',
  'User account is unavailable': 'messages.loginFailed',
  'Validation failed': 'messages.validationFailed',
  'Product not found': 'messages.productSaveFailed',
  'Product SKU or barcode already exists': 'messages.productSaveFailed',
  'Customer not found': 'messages.customerSaveFailed',
  'Employee not found': 'messages.employeeSaveFailed',
  'Username already exists': 'messages.employeeSaveFailed',
  'Insufficient stock for this product': 'messages.saleFailed',
  'Discount cannot exceed subtotal': 'messages.validationFailed',
  'Order not found': 'messages.orderStatusFailed',
  'Sale not found': 'messages.saleFailed',
  'Sale has already been returned': 'messages.saleFailed',
  'Terminal orders cannot change status': 'messages.orderStatusFailed',
  'Terminal orders cannot be edited': 'messages.orderStatusFailed',
  'Backup file not found': 'messages.restoreFailed',
  'Image file is required': 'messages.validationFailed',
  'User not found': 'messages.employeeSaveFailed'
};

export const getApiErrorMessage = (error, t, fallbackKey = 'messages.unknownError') => {
  if (!error.response) return t('messages.networkError');
  const message = error.response?.data?.message;
  if (!message) return t(fallbackKey);
  
  if (apiErrorMap[message]) return t(apiErrorMap[message]);
  
  // Handle dynamic error messages
  if (message.startsWith('Insufficient stock for')) return t('messages.saleFailed') + ': ' + message;
  if (message.startsWith('Product ') && message.includes('is unavailable')) return t('messages.saleFailed') + ': ' + message;

  return message;
};
