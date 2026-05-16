const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Load models
const User = require('../models/User');
const Medicine = require('../models/Medicine');
const Pharmacy = require('../models/Pharmacy');
const Stock = require('../models/Stock');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/medinfo';

const sampleMedicines = [
  {
    name: 'Aspirin',
    uses: ['Relief of mild to moderate pain', 'Reduction of fever', 'Anti-inflammatory treatment', 'Prevention of blood clots'],
    dosage: 'Adults: 325-650mg every 4-6 hours as needed. Do not exceed 4000mg per day.',
    sideEffects: ['Nausea', 'Stomach upset', 'Heartburn', 'Drowsiness', 'Ringing in ears (tinnitus)'],
    precautions: ['Do not use in children or teenagers with viral infections', 'Avoid if allergic to NSAIDs', 'Use with caution in elderly patients'],
    warnings: ['May cause stomach bleeding', 'Not for children under 12 with fever', 'Avoid alcohol while taking this medicine'],
    category: 'Pharmaceutical',
    source: 'OpenFDA',
    verified: true,
  },
  {
    name: 'Paracetamol',
    uses: ['Relief of mild to moderate pain', 'Reduction of fever', 'Headache relief', 'Toothache pain relief'],
    dosage: 'Adults: 500-1000mg every 4-6 hours. Maximum 4000mg daily.',
    sideEffects: ['Rare allergic reactions', 'Skin rash at high doses', 'Liver damage if overused'],
    precautions: ['Do not exceed recommended dose', 'Avoid if you have liver disease', 'Check other medications for paracetamol content'],
    warnings: ['Overdose can cause serious liver damage', 'Do not take with alcohol'],
    category: 'Pharmaceutical',
    source: 'OpenFDA',
    verified: true,
  },
  {
    name: 'Ibuprofen',
    uses: ['Relief of pain and inflammation', 'Fever reduction', 'Arthritis treatment', 'Menstrual pain relief'],
    dosage: 'Adults: 200-400mg every 4-6 hours. Maximum 1200mg daily (OTC).',
    sideEffects: ['Stomach upset', 'Nausea', 'Dizziness', 'Headache', 'Elevated blood pressure'],
    precautions: ['Take with food or milk', 'Avoid if you have kidney problems', 'Not recommended during pregnancy (3rd trimester)'],
    warnings: ['Risk of heart attack and stroke', 'Can cause stomach bleeding', 'Pregnancy warning – avoid in last trimester'],
    category: 'Pharmaceutical',
    source: 'OpenFDA',
    verified: true,
  },
  {
    name: 'Amoxicillin',
    uses: ['Treatment of bacterial infections', 'Ear infections', 'Throat infections', 'Urinary tract infections', 'Pneumonia'],
    dosage: 'Adults: 250-500mg every 8 hours or 500-875mg every 12 hours.',
    sideEffects: ['Diarrhea', 'Stomach upset', 'Rash', 'Vomiting', 'Allergic reactions'],
    precautions: ['Inform doctor of penicillin allergy', 'Complete full course even if feeling better', 'Take as directed by doctor'],
    warnings: ['Allergic reaction risk – seek immediate medical help if you develop rash or difficulty breathing'],
    category: 'Pharmaceutical',
    source: 'OpenFDA',
    verified: true,
  },
  {
    name: 'Metformin',
    uses: ['Treatment of type 2 diabetes', 'Blood sugar control', 'Prevention of diabetes complications'],
    dosage: 'Starting: 500mg twice daily with meals. Max: 2550mg daily.',
    sideEffects: ['Nausea', 'Diarrhea', 'Stomach pain', 'Metallic taste', 'Lactic acidosis (rare)'],
    precautions: ['Take with food to reduce side effects', 'Monitor kidney function', 'Avoid alcohol'],
    warnings: ['Risk of lactic acidosis – seek immediate help if you develop muscle pain, difficulty breathing', 'Not for use with severe kidney disease'],
    category: 'Pharmaceutical',
    source: 'OpenFDA',
    verified: true,
  },
  {
    name: 'Tulsi (Holy Basil)',
    uses: ['Immune system support', 'Stress relief', 'Respiratory infections', 'Anti-inflammatory', 'Fever reduction'],
    dosage: 'Tea: 1-2 teaspoons dried leaves in hot water, 2-3 times daily. Supplement: 300-600mg daily.',
    sideEffects: ['Generally well tolerated', 'May slow blood clotting', 'Not for use during pregnancy'],
    precautions: ['Consult doctor if on blood thinners', 'Avoid during pregnancy', 'Not for use in infants'],
    warnings: ['May affect blood sugar levels', 'Pregnancy warning – avoid during pregnancy'],
    category: 'Ayurvedic',
    source: 'OpenFDA',
    verified: true,
  },
  {
    name: 'Triphala',
    uses: ['Digestive health', 'Constipation relief', 'Detoxification', 'Eye health', 'Antioxidant support'],
    dosage: '500mg-1g powder with warm water at bedtime. Or as directed by Ayurvedic practitioner.',
    sideEffects: ['Loose stools (at high doses)', 'Stomach cramps', 'Diarrhea'],
    precautions: ['Start with low dose', 'Avoid during pregnancy', 'Not for children without medical supervision'],
    warnings: ['May cause diarrhea if overused', 'Pregnancy warning'],
    category: 'Ayurvedic',
    source: 'OpenFDA',
    verified: true,
  },
  {
    name: 'Ginger Tea',
    uses: ['Nausea relief', 'Digestive support', 'Anti-inflammatory', 'Cold and flu relief', 'Motion sickness'],
    dosage: 'Tea: 1-2 cups daily using fresh ginger slices. Supplement: 250mg 4 times daily.',
    sideEffects: ['Heartburn', 'Mouth irritation', 'Bloating'],
    precautions: ['High doses may increase bleeding risk', 'Consult doctor if on blood thinners', 'Moderate use during pregnancy'],
    warnings: ['Store in cool dry place', 'Consult doctor before use if pregnant'],
    category: 'Home Remedies',
    source: 'OpenFDA',
    verified: true,
  },
  {
    name: 'Honey and Lemon',
    uses: ['Sore throat relief', 'Cough suppression', 'Vitamin C boost', 'Antibacterial properties', 'Digestive aid'],
    dosage: '1-2 tablespoons honey with lemon juice in warm water, 2-3 times daily.',
    sideEffects: ['High sugar content – not for diabetics in large amounts', 'Tooth enamel erosion with excessive lemon'],
    precautions: ['Do not give honey to infants under 1 year', 'Use raw honey for maximum benefit'],
    warnings: ['Not for children under 1 year – risk of infant botulism'],
    category: 'Home Remedies',
    source: 'OpenFDA',
    verified: true,
  },
  {
    name: 'Ashwagandha',
    uses: ['Stress and anxiety reduction', 'Adaptogenic support', 'Testosterone and fertility support', 'Improved athletic performance', 'Better sleep'],
    dosage: '300-500mg extract daily. Powder: 1-2 teaspoons with warm milk.',
    sideEffects: ['Digestive upset', 'Drowsiness at high doses', 'Thyroid interaction'],
    precautions: ['Avoid during pregnancy', 'Not for use with immunosuppressants', 'Consult doctor if thyroid condition'],
    warnings: ['Pregnancy warning – avoid during pregnancy', 'May cause drowsiness – avoid driving'],
    category: 'Ayurvedic',
    source: 'OpenFDA',
    verified: true,
  },
];

async function seedDatabase() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Medicine.deleteMany({});
    await Pharmacy.deleteMany({});
    await Stock.deleteMany({});
    console.log('🗑️  Cleared existing data');

    // Create users
    const hashedPassword = await bcrypt.hash('password123', 10);

    const customer = await User.create({
      name: 'Rahul Sharma',
      email: 'rahul@example.com',
      password: hashedPassword,
      role: 'customer',
    });

    const store1 = await User.create({
      name: 'MedPlus Admin',
      email: 'medplus@example.com',
      password: hashedPassword,
      role: 'medical_store',
    });

    const store2 = await User.create({
      name: 'Apollo Pharmacy',
      email: 'apollo@example.com',
      password: hashedPassword,
      role: 'medical_store',
    });

    console.log('✅ Created 3 users');

    // Create medicines
    const medicines = await Medicine.insertMany(sampleMedicines);
    console.log(`✅ Created ${medicines.length} medicines`);

    // Create pharmacies
    const pharmacy1 = await Pharmacy.create({
      ownerId: store1._id,
      name: 'MedPlus Pharmacy',
      address: '12, MG Road, Bengaluru, Karnataka 560001',
      city: 'Bengaluru',
      pincode: '560001',
      latitude: 12.9716,
      longitude: 77.5946,
      phone: '+91-9876543210',
      rating: 4.5,
      ownerName: 'MedPlus Admin',
    });

    const pharmacy2 = await Pharmacy.create({
      ownerId: store2._id,
      name: 'Apollo Pharmacy',
      address: '45, Indiranagar, Bengaluru, Karnataka 560038',
      city: 'Bengaluru',
      pincode: '560038',
      latitude: 12.9784,
      longitude: 77.6408,
      phone: '+91-9123456789',
      rating: 4.8,
      ownerName: 'Apollo Pharmacy',
    });

    console.log('✅ Created 2 pharmacies');

    // Create stock
    await Stock.create({ pharmacyId: pharmacy1._id, medicineId: medicines[0]._id, quantity: 50 }); // Aspirin - Available
    await Stock.create({ pharmacyId: pharmacy1._id, medicineId: medicines[1]._id, quantity: 5 });  // Paracetamol - Limited
    await Stock.create({ pharmacyId: pharmacy1._id, medicineId: medicines[2]._id, quantity: 0 });  // Ibuprofen - Out of Stock
    await Stock.create({ pharmacyId: pharmacy1._id, medicineId: medicines[3]._id, quantity: 20 }); // Amoxicillin - Available
    await Stock.create({ pharmacyId: pharmacy1._id, medicineId: medicines[7]._id, quantity: 15 }); // Ginger Tea - Available

    await Stock.create({ pharmacyId: pharmacy2._id, medicineId: medicines[1]._id, quantity: 100 }); // Paracetamol - Available
    await Stock.create({ pharmacyId: pharmacy2._id, medicineId: medicines[2]._id, quantity: 3 });   // Ibuprofen - Limited
    await Stock.create({ pharmacyId: pharmacy2._id, medicineId: medicines[4]._id, quantity: 25 });  // Metformin - Available
    await Stock.create({ pharmacyId: pharmacy2._id, medicineId: medicines[5]._id, quantity: 8 });   // Tulsi - Limited

    console.log('✅ Created stock for pharmacies');
    console.log('\n🎉 Seed data created successfully!\n');
    console.log('📋 Test Credentials:');
    console.log('   Customer: rahul@example.com / password123');
    console.log('   Medical Store 1: medplus@example.com / password123');
    console.log('   Medical Store 2: apollo@example.com / password123');

  } catch (error) {
    console.error('❌ Seed error:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

seedDatabase();
