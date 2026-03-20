// Simple test to check if imports work
console.log('Testing imports...');

try {
  // Test basic imports
  const express = require('express');
  console.log('✅ Express imported successfully');
  
  const { HashValidationService } = require('./dist/services/hashValidationService');
  console.log('✅ HashValidationService imported successfully');
  
  console.log('All imports working correctly!');
} catch (error) {
  console.error('❌ Import error:', error.message);
  console.error('Stack:', error.stack);
}
