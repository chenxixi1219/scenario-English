
import { Scenario, Theme } from './types';

export const THEMES: Theme[] = [
  { id: 'airport', name: '机场', icon: '✈️' },
  { id: 'hotel', name: '酒店', icon: '🏨' },
  { id: 'traffic', name: '交通', icon: '🚕' },
  { id: 'dining', name: '餐饮', icon: '🍔' },
  { id: 'shopping', name: '购物', icon: '🛍️' },
  { id: 'social', name: '社交', icon: '👋' },
  { id: 'sights', name: '景点', icon: '📸' }
];

export const SCENARIOS: Scenario[] = [
  // Airport
  { id: 'air-checkin', themeId: 'airport', title: 'Airport Check-in', icon: '🧳', description: 'Checking in your luggage at the counter.', npcRole: 'Check-in Agent' },
  { id: 'air-security', themeId: 'airport', title: 'Security Check', icon: '👮', description: 'Passing through airport security.', npcRole: 'Security Officer' },
  { id: 'air-info', themeId: 'airport', title: 'Information Desk', icon: 'ℹ️', description: 'Asking about your gate or flight status.', npcRole: 'Info Staff' },
  { id: 'air-plane', themeId: 'airport', title: 'On the Plane', icon: '✈️', description: 'Ordering a drink or asking for a blanket.', npcRole: 'Flight Attendant' },
  
  // Hotel
  { id: 'hotel-checkin', themeId: 'hotel', title: 'Hotel Check-in', icon: '🏨', description: 'Arrive and get your room key.', npcRole: 'Receptionist' },
  { id: 'hotel-service', themeId: 'hotel', title: 'Room Service', icon: '🛎️', description: 'Ordering food to your room.', npcRole: 'Service Staff' },
  { id: 'hotel-issues', themeId: 'hotel', title: 'Room Issues', icon: '🔧', description: 'Reporting a broken faucet or light.', npcRole: 'Maintenance' },
  { id: 'hotel-checkout', themeId: 'hotel', title: 'Check-out', icon: '💳', description: 'Settling the bill and leaving.', npcRole: 'Receptionist' },

  // Traffic
  { id: 'traffic-taxi', themeId: 'traffic', title: 'Taking a Taxi', icon: '🚕', description: 'Telling the driver your destination.', npcRole: 'Taxi Driver' },
  { id: 'traffic-subway', themeId: 'traffic', title: 'Subway/Bus', icon: '🚇', description: 'Buying tickets or asking for the route.', npcRole: 'Station Staff' },
  { id: 'traffic-directions', themeId: 'traffic', title: 'Asking Directions', icon: '📍', description: 'Finding your way in a new city.', npcRole: 'Local Pedestrian' },
  { id: 'traffic-rental', themeId: 'traffic', title: 'Car Rental', icon: '🚗', description: 'Renting a vehicle for your trip.', npcRole: 'Rental Agent' },

  // Dining
  { id: 'dining-reserve', themeId: 'dining', title: 'Reservation', icon: '📞', description: 'Booking a table in advance.', npcRole: 'Host' },
  { id: 'dining-order', themeId: 'dining', title: 'Ordering Food', icon: '🍔', description: 'Choosing your meal from the menu.', npcRole: 'Server' },
  { id: 'dining-recommend', themeId: 'dining', title: 'Recommendations', icon: '😋', description: 'Asking what is good to eat.', npcRole: 'Waiter' },
  { id: 'dining-bill', themeId: 'dining', title: 'Paying the Bill', icon: '🧾', description: 'Asking for the check and paying.', npcRole: 'Server' },

  // Shopping
  { id: 'shop-price', themeId: 'shopping', title: 'Price/Size', icon: '🏷️', description: 'Asking about cost or trying on clothes.', npcRole: 'Sales Assistant' },
  { id: 'shop-discount', themeId: 'shopping', title: 'Asking Discount', icon: '📉', description: 'Negotiating or asking for a sale.', npcRole: 'Shopkeeper' },
  { id: 'shop-refund', themeId: 'shopping', title: 'Tax Refund', icon: '🏦', description: 'Handling VAT/Tax refund paperwork.', npcRole: 'Refund Clerk' },
  { id: 'shop-payment', themeId: 'shopping', title: 'At the Cashier', icon: '🛒', description: 'Completing your purchase.', npcRole: 'Cashier' },

  // Social
  { id: 'social-intro', themeId: 'social', title: 'Introductions', icon: '👋', description: 'Meeting someone for the first time.', npcRole: 'New Friend' },
  { id: 'social-plans', themeId: 'social', title: 'Making Plans', icon: '🗓️', description: 'Inviting someone for coffee or dinner.', npcRole: 'Acquaintance' },
  { id: 'social-emergency', themeId: 'social', title: 'Emergency Help', icon: '🆘', description: 'Asking for help in a difficult situation.', npcRole: 'Stranger' },
  { id: 'social-smalltalk', themeId: 'social', title: 'Small Talk', icon: '💬', description: 'Chatting about weather or travel.', npcRole: 'Fellow Traveler' },

  // Sights
  { id: 'sights-tickets', themeId: 'sights', title: 'Ticket Office', icon: '🎟️', description: 'Buying entry tickets for an attraction.', npcRole: 'Ticket Agent' },
  { id: 'sights-hours', themeId: 'sights', title: 'Opening Hours', icon: '🕒', description: 'Asking when the place opens or closes.', npcRole: 'Staff' },
  { id: 'sights-tour', themeId: 'sights', title: 'Guided Tour', icon: '🎧', description: 'Asking for an audio guide or tour.', npcRole: 'Tour Guide' },
  { id: 'sights-photo', themeId: 'sights', title: 'Taking Photos', icon: '📸', description: 'Asking someone to take your picture.', npcRole: 'Passerby' }
];

export const COLORS = {
  primary: '#FF9600', 
  secondary: '#1CB0F6', 
  text: '#4B4B4B',
  success: '#58CC02',
  warning: '#FFC800',
  error: '#EA2B2B',
  bg: '#FFFFFF'
};

export const DIFFICULTY_TIMERS = {
  ENTRY: 40,
  INTERMEDIATE: 20,
  ADVANCED: 10
};
