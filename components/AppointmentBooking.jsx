'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/components/LanguageProvider';

export default function AppointmentBooking() {
  const { language } = useLanguage();
  // State management
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const hasTrackedRef = useRef(false);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [availableDates, setAvailableDates] = useState([]);
  const [clinicSchedule, setClinicSchedule] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [otherProvince, setOtherProvince] = useState('');

  // Form data
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    gender: '',
    healthcareProvince: '',
    healthcareNumber: '',
    dateOfBirth: '',
    cellPhone: '',
    address: '',
    country: 'Canada',
    postalCode: '',
    appointmentDate: '',
    appointmentTime: '',
    reason: '',
    notes: '',
    urgency: 'medium'
  });

  // Canadian provinces
  const canadianProvinces = [
    'Alberta',
    'British Columbia',
    'Manitoba',
    'New Brunswick',
    'Newfoundland and Labrador',
    'Northwest Territories',
    'Nova Scotia',
    'Nunavut',
    'Ontario',
    'Prince Edward Island',
    'Quebec',
    'Saskatchewan',
    'Yukon'
  ];

  const fetchClinicData = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/appointments');
      const data = await response.json();
      
      if (data.success) {
        setClinicSchedule(data.clinicSchedule || []);
        setAvailableDates(data.availableDates || []);
      } else {
        setError(data.message || 'Failed to load clinic information');
      }
    } catch (error) {
      console.error('Error fetching clinic data:', error);
      setError('Failed to load clinic information. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableSlots = async (date) => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/appointments?date=${date}`);
      const data = await response.json();
      
      if (data.success) {
        setAvailableSlots(data.slots);
      } else {
        setError(data.message);
        setAvailableSlots([]);
      }
    } catch (error) {
      console.error('Error fetching slots:', error);
      setError('Failed to fetch available slots');
      setAvailableSlots([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Ensure booking page always starts at the top on mobile/iOS navigation
    if (typeof window !== 'undefined' && !window.location.hash) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
    let active = true;
    (async () => {
      try {
        const response = await fetch('/api/appointments');
        const data = await response.json();
        if (!active) return;
        if (data.success) {
          setClinicSchedule(data.clinicSchedule || []);
          setAvailableDates(data.availableDates || []);
        } else {
          setError(data.message || 'Failed to load clinic information');
        }
      } catch (err) {
        if (!active) return;
        console.error('Error fetching clinic data:', err);
        setError('Failed to load clinic information. Please try again.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Format date display - SIMPLE FIX: No timezone complexity
  const formatDateDisplay = (dateString) => {
    if (!dateString) return '';
    
    // If it's a YYYY-MM-DD string, format it nicely
    if (typeof dateString === 'string' && dateString.match(/^\d{4}-\d{2}-\d{2}$/)) {
      const [year, month, day] = dateString.split('-');
      const dateObj = new Date(year, month - 1, day);
      
      const options = { 
        weekday: 'long', 
        month: 'long', 
        day: 'numeric', 
        year: 'numeric' 
      };
      const locale = { en: 'en-CA', fr: 'fr-CA', de: 'de-DE', es: 'es-ES' }[language];
      return dateObj.toLocaleDateString(locale, options);
    }
    
    return dateString;
  };

  const handleDateSelect = (date) => {
    // Fully booked dates are displayed but cannot be selected
    const dateInfo = availableDates.find((d) => d.date === date);
    if (dateInfo?.isFullyBooked) return;

    setSelectedDate(date);
    setFormData(prev => ({ ...prev, appointmentDate: date }));
    setSelectedTime('');
    setStep(2);
    fetchAvailableSlots(date);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleTimeSelect = (time) => {
    setSelectedTime(time);
    setFormData(prev => ({ ...prev, appointmentTime: time }));
    setStep(3);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type } = e.target;
    
    if (type === 'radio') {
      setFormData(prev => ({ ...prev, [name]: value }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleHealthcareProvinceChange = (e) => {
    const value = e.target.value;
    setFormData(prev => ({ ...prev, healthcareProvince: value }));
    
    if (value !== 'Other') {
      setOtherProvince('');
    }
  };

  const handleOtherProvinceChange = (e) => {
    const value = e.target.value;
    setOtherProvince(value);
    setFormData(prev => ({ ...prev, healthcareProvince: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    const finalFormData = {
      ...formData,
      healthcareProvince: formData.healthcareProvince === 'Other' ? otherProvince : formData.healthcareProvince,
      country: 'Canada'
    };

    try {
      const response = await fetch('/api/appointments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(finalFormData),
      });

      const data = await response.json();

      if (data.success) {
        // Fire GTM conversion event only once after confirmed API success
        if (typeof window !== 'undefined' && !hasTrackedRef.current) {
          hasTrackedRef.current = true;

          window.dataLayer = window.dataLayer || [];
          window.dataLayer.push({
            event: 'appointment_booking',
            appointmentDate: formData.appointmentDate,
            appointmentTime: formData.appointmentTime,
            reason: formData.reason,
          });
        }

        setSuccess('Appointment booked successfully! You will receive a confirmation email.');
        setStep(4);
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        
        // Reset form
        setFormData({
          firstName: '',
          lastName: '',
          email: '',
          gender: '',
          healthcareProvince: '',
          healthcareNumber: '',
          dateOfBirth: '',
          cellPhone: '',
          address: '',
          country: 'Canada',
          postalCode: '',
          appointmentDate: '',
          appointmentTime: '',
          reason: '',
          notes: '',
          urgency: 'medium'
        });
        setOtherProvince('');
        setSelectedDate('');
        setSelectedTime('');
      } else {
        setError(data.message);
      }
    } catch (error) {
      setError('Failed to book appointment. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setStep(1);
    setSelectedDate('');
    setSelectedTime('');
    setOtherProvince('');
    setError('');
    setSuccess('');
    fetchClinicData();
  };

  return (
    <div className="min-h-screen py-6 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        {/* Top Navigation Link */}
        <div className="mb-5">
          <Link
            href="/appointment"
            className="inline-flex items-center gap-2 text-sm font-semibold text-sky-700 hover:text-sky-900 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Appointment Options
          </Link>
        </div>

        {/* Header Section */}
        <div className="text-center mb-8 sm:mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-sky-100/80 border border-sky-200 text-sky-800 text-xs font-bold uppercase tracking-wider mb-3">
            <span className="w-2 h-2 rounded-full bg-sky-600" />
            Same-Day &amp; Walk-In Booking
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mb-2">
            Book Your Appointment
          </h1>
          <p className="text-slate-600 text-sm sm:text-base max-w-xl mx-auto">
            Select an available date and time slot below to reserve your visit at St Mary Rideau Family Clinic.
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xl shadow-sky-950/5 border border-sky-100/90 overflow-hidden">
          {/* Progress Bar */}
          <div className="bg-slate-50/80 border-b border-slate-200/80 px-4 sm:px-8 py-5">
            <div className="flex items-center justify-between max-w-3xl mx-auto">
              {[
                { num: 1, label: 'Select Date' },
                { num: 2, label: 'Select Time' },
                { num: 3, label: 'Your Details' },
                { num: 4, label: 'Confirmation' },
              ].map((item, idx) => (
                <div key={item.num} className={`flex items-center ${idx < 3 ? 'flex-1' : ''}`}>
                  <div className="flex items-center">
                    <div
                      className={`flex-shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-200 ${
                        step === item.num
                          ? 'bg-sky-600 text-white ring-4 ring-sky-100 shadow-sm'
                          : step > item.num
                          ? 'bg-sky-500 text-white'
                          : 'bg-white text-slate-400 border-2 border-slate-200'
                      }`}
                    >
                      {step > item.num ? (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        item.num
                      )}
                    </div>
                    <div className="ml-2.5 hidden sm:block">
                      <div
                        className={`text-sm font-semibold whitespace-nowrap ${
                          step >= item.num ? 'text-slate-900' : 'text-slate-400'
                        }`}
                      >
                        {item.label}
                      </div>
                    </div>
                  </div>
                  {idx < 3 && (
                    <div
                      className={`h-1 flex-1 mx-2 sm:mx-4 rounded-full transition-colors duration-300 ${
                        step > item.num ? 'bg-sky-500' : 'bg-slate-200'
                      }`}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Content Area */}
          <div className="p-5 sm:p-8 lg:p-10">
            {/* Error/Success Messages */}
            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 border-l-4 border-l-red-500 p-4 rounded-xl">
                <div className="flex items-start sm:items-center gap-3">
                  <svg className="w-5 h-5 text-red-500 shrink-0 mt-0.5 sm:mt-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-sm font-medium text-red-800">{error}</p>
                </div>
              </div>
            )}

            {success && (
              <div className="mb-6 bg-emerald-50 border border-emerald-200 border-l-4 border-l-emerald-500 p-4 rounded-xl">
                <div className="flex items-start sm:items-center gap-3">
                  <svg className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5 sm:mt-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <p className="text-sm font-medium text-emerald-800">{success}</p>
                </div>
              </div>
            )}

            {/* Step 1: Select Date */}
            {step === 1 && (
              <div>
                <div className="text-center mb-8">
                  <h2 className="text-2xl font-bold text-slate-900 mb-2">Select Appointment Date</h2>
                  <p className="text-sm sm:text-base text-slate-600">Choose an available date below to view open time slots</p>
                </div>

                {/* Available Dates */}
                {loading ? (
                  <div className="text-center py-14">
                    <div className="inline-block animate-spin rounded-full h-11 w-11 border-4 border-sky-100 border-t-sky-600"></div>
                    <p className="mt-4 text-slate-600 font-medium text-sm">Loading available dates...</p>
                  </div>
                ) : availableDates.length > 0 ? (
                  <div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {availableDates.map((dateInfo) => (
                        <button
                          key={dateInfo.date}
                          type="button"
                          onClick={() => handleDateSelect(dateInfo.date)}
                          disabled={dateInfo.isFullyBooked}
                          aria-disabled={dateInfo.isFullyBooked}
                          className={`group p-5 rounded-2xl border-2 transition-all duration-200 text-left ${
                            dateInfo.isFullyBooked
                              ? 'border-slate-200 bg-slate-50/80 opacity-75 cursor-not-allowed'
                              : selectedDate === dateInfo.date
                              ? 'border-sky-600 bg-sky-50/70 shadow-md shadow-sky-100'
                              : 'border-slate-200 bg-white hover:border-sky-400 hover:shadow-md hover:-translate-y-0.5'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="text-lg font-bold text-slate-900">
                                {formatDateDisplay(dateInfo.date).split(',')[0]}
                              </div>
                              <div className="text-sm text-slate-600 mt-0.5">
                                {formatDateDisplay(dateInfo.date).split(',').slice(1).join(',')}
                              </div>
                            </div>
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-bold shrink-0 ${
                                dateInfo.isToday
                                  ? 'bg-sky-100 text-sky-800'
                                  : dateInfo.isTomorrow
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {dateInfo.isToday ? 'Today' : dateInfo.isTomorrow ? 'Tomorrow' : dateInfo.dayName}
                            </span>
                          </div>
                          <div className="flex items-center justify-between mt-4 pt-3.5 border-t border-slate-100">
                            {dateInfo.isFullyBooked ? (
                              <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700">
                                Fully Booked
                              </span>
                            ) : (
                              <>
                                <span className="text-xs font-medium text-slate-500">Available slots</span>
                                <span className="inline-flex items-center gap-1 text-sm font-bold text-sky-700">
                                  {dateInfo.availableSlots || 0}
                                  <svg className="w-4 h-4 text-sky-500 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                  </svg>
                                </span>
                              </>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-14 px-4 bg-slate-50 rounded-2xl border border-slate-200/80">
                    <div className="w-14 h-14 bg-white rounded-full border border-slate-200 flex items-center justify-center mx-auto mb-4 shadow-sm">
                      <svg className="w-7 h-7 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <p className="text-slate-800 text-lg font-bold mb-1">No available dates found</p>
                    <p className="text-slate-500 text-sm mb-6">Please check back shortly or call our clinic at (343) 887-3470.</p>
                    <button
                      type="button"
                      onClick={fetchClinicData}
                      className="px-6 py-2.5 bg-sky-600 text-white text-sm font-semibold rounded-xl hover:bg-sky-700 transition-colors shadow-sm"
                    >
                      Refresh Available Dates
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Step 2: Select Time */}
            {step === 2 && (
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-5 border-b border-slate-100">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center text-sm font-semibold text-sky-700 hover:text-sky-900 transition-colors self-start"
                  >
                    <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Back to dates
                  </button>
                  <div className="sm:text-right">
                    <h2 className="text-2xl font-bold text-slate-900">Select Time</h2>
                    <p className="text-sm font-medium text-sky-700">{selectedDate && formatDateDisplay(selectedDate)}</p>
                  </div>
                </div>

                {loading ? (
                  <div className="text-center py-14">
                    <div className="inline-block animate-spin rounded-full h-11 w-11 border-4 border-sky-100 border-t-sky-600"></div>
                    <p className="mt-4 text-slate-600 font-medium text-sm">Loading available time slots...</p>
                  </div>
                ) : availableSlots.length > 0 ? (
                  <div>
                    <div className="mb-6">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-4">Available Time Slots</h3>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                        {availableSlots.map((slot, index) => (
                          <button
                            key={index}
                            type="button"
                            onClick={() => handleTimeSelect(slot.time)}
                            disabled={!slot.available}
                            className={`relative p-4 rounded-xl text-center transition-all duration-200 border-2 ${
                              selectedTime === slot.time
                                ? 'bg-sky-600 border-sky-600 text-white shadow-lg shadow-sky-200'
                                : slot.available
                                ? 'bg-white text-slate-900 border-slate-200 hover:border-sky-400 hover:shadow-md hover:-translate-y-0.5'
                                : 'bg-slate-50 text-slate-400 border-slate-200/80 cursor-not-allowed'
                            }`}
                          >
                            <div className="text-lg font-bold">{slot.time}</div>
                            <div className="text-xs font-medium mt-1">
                              {slot.available ? (
                                <span className={`inline-flex items-center ${selectedTime === slot.time ? 'text-sky-100' : 'text-emerald-700'}`}>
                                  <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${selectedTime === slot.time ? 'bg-white' : 'bg-emerald-500'}`}></span>
                                  Available
                                </span>
                              ) : (
                                <span className="inline-flex items-center text-slate-400">
                                  <span className="w-1.5 h-1.5 bg-slate-300 rounded-full mr-1.5"></span>
                                  Booked
                                </span>
                              )}
                            </div>
                            {selectedTime === slot.time && (
                              <div className="absolute -top-2 -right-2">
                                <div className="w-6 h-6 bg-emerald-500 rounded-full flex items-center justify-center shadow-sm ring-2 ring-white">
                                  <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                                  </svg>
                                </div>
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    </div>

                    {selectedTime && (
                      <div className="mt-8 pt-6 border-t border-slate-200">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Selected time</p>
                            <p className="text-xl font-bold text-slate-900">{selectedTime}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setStep(3)}
                            className="w-full sm:w-auto px-7 py-3 bg-sky-600 text-white font-semibold rounded-xl hover:bg-sky-700 transition-colors shadow-sm flex items-center justify-center gap-2"
                          >
                            Continue to Details
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-14 px-4 bg-slate-50 rounded-2xl border border-slate-200/80">
                    <svg className="w-12 h-12 text-slate-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <p className="text-slate-800 text-lg font-bold mb-1">No available time slots for this date</p>
                    <p className="text-slate-500 text-sm mb-6">Please select another date to continue.</p>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="px-6 py-2.5 bg-sky-600 text-white text-sm font-semibold rounded-xl hover:bg-sky-700 transition-colors shadow-sm"
                    >
                      Choose Another Date
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Step 3: Personal Details */}
            {step === 3 && (
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-5 border-b border-slate-100">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center text-sm font-semibold text-sky-700 hover:text-sky-900 transition-colors self-start"
                  >
                    <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Back to time selection
                  </button>
                  <div className="sm:text-right">
                    <h2 className="text-2xl font-bold text-slate-900">Your Information</h2>
                    <p className="text-sm text-slate-600">Complete your appointment details</p>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Appointment Summary Card */}
                  <div className="bg-gradient-to-r from-sky-50 to-blue-50/70 rounded-2xl p-5 sm:p-6 border border-sky-200/80">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-9 h-9 bg-white rounded-xl border border-sky-200 flex items-center justify-center shrink-0">
                        <svg className="w-5 h-5 text-sky-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 text-base">Appointment Summary</h3>
                        <p className="text-xs text-slate-600">Review your selected date, time, and clinic location</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="flex items-center p-3 bg-white rounded-xl border border-sky-100 shadow-sm">
                        <svg className="w-5 h-5 text-sky-600 mr-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        <div className="min-w-0">
                          <p className="text-xs text-slate-500">Date</p>
                          <p className="text-sm font-bold text-slate-900 truncate">{selectedDate && formatDateDisplay(selectedDate)}</p>
                        </div>
                      </div>
                      <div className="flex items-center p-3 bg-white rounded-xl border border-sky-100 shadow-sm">
                        <svg className="w-5 h-5 text-sky-600 mr-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <div>
                          <p className="text-xs text-slate-500">Time</p>
                          <p className="text-sm font-bold text-slate-900">{selectedTime}</p>
                        </div>
                      </div>
                      <div className="flex items-center p-3 bg-white rounded-xl border border-sky-100 shadow-sm">
                        <svg className="w-5 h-5 text-sky-600 mr-3 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        </svg>
                        <div className="min-w-0">
                          <p className="text-xs text-slate-500">Location</p>
                          <p className="text-sm font-bold text-slate-900 truncate">158 Rideau St, Ottawa</p>
                        </div>
                      </div>
                    </div>
                  </div>

                {/* Personal Information Section */}
                <div className="bg-white rounded-xl border border-gray-200 p-6">
                  <div className="flex items-center mb-6">
                    <div className="w-8 h-8 bg-sky-100 rounded-lg flex items-center justify-center mr-3">
                      <svg className="w-4 h-4 text-sky-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">Personal Information</h3>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        First Name *
                      </label>
                      <input
                        type="text"
                        name="firstName"
                        value={formData.firstName}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-gray-700 focus:border-sky-500 transition-colors"
                        placeholder="Enter your first name"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Last Name *
                      </label>
                      <input
                        type="text"
                        name="lastName"
                        value={formData.lastName}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-gray-700 focus:border-sky-500 transition-colors"
                        placeholder="Enter your last name"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Email Address *
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-gray-700 focus:border-sky-500 transition-colors"
                        placeholder="your.email@example.com"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Phone Number *
                      </label>
                      <input
                        type="tel"
                        name="cellPhone"
                        value={formData.cellPhone}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-gray-700 focus:border-sky-500 transition-colors"
                        placeholder="(123) 456-7890"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Date of Birth *
                      </label>
                      <input
                        type="date"
                        name="dateOfBirth"
                        value={formData.dateOfBirth}
                        onChange={handleInputChange}
                        required
                        max={new Date().toISOString().split('T')[0]}
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-gray-700 focus:border-sky-500 transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Gender *
                      </label>
                      <select
                        name="gender"
                        value={formData.gender}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-gray-700 focus:border-sky-500 transition-colors"
                      >
                        <option value="">Select Gender</option>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Address Information Section */}
                <div className="bg-white rounded-xl border border-gray-200 p-6">
                  <div className="flex items-center mb-6">
                    <div className="w-8 h-8 bg-sky-100 rounded-lg flex items-center justify-center mr-3">
                      <svg className="w-4 h-4 text-sky-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">Address Information</h3>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="md:col-span-2">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Street Address *
                      </label>
                      <input
                        type="text"
                        name="address"
                        value={formData.address}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-gray-700 focus:border-sky-500 transition-colors"
                        placeholder="123 Main Street, Ottawa, Ontario"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Country
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value="Canada"
                          readOnly
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-gray-50 text-gray-700"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Postal Code *
                      </label>
                      <input
                        type="text"
                        name="postalCode"
                        value={formData.postalCode}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-gray-700 focus:border-sky-500 transition-colors"
                        placeholder="A1B 2C3"
                      />
                    </div>
                  </div>
                </div>

                {/* Healthcare Information Section */}
                <div className="bg-white rounded-xl border border-gray-200 p-6">
                  <div className="flex items-center mb-6">
                    <div className="w-8 h-8 bg-sky-100 rounded-lg flex items-center justify-center mr-3">
                      <svg className="w-4 h-4 text-sky-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">Healthcare Information</h3>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Healthcare Number *
                      </label>
                      <input
                        type="text"
                        name="healthcareNumber"
                        value={formData.healthcareNumber}
                        onChange={handleInputChange}
                        required
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-gray-700 focus:border-sky-500 transition-colors"
                        placeholder="e.g., 123456789"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Healthcare Province *
                      </label>
                      <select
                        name="healthcareProvince"
                        value={formData.healthcareProvince}
                        onChange={handleHealthcareProvinceChange}
                        required
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-gray-700 focus:border-sky-500 transition-colors"
                      >
                        <option value="">Select Province/Territory</option>
                        {canadianProvinces.map(province => (
                          <option key={province} value={province}>{province}</option>
                        ))}
                        <option value="Other">Other (Please specify)</option>
                      </select>
                    </div>
                  </div>

                  {/* Other Province Input */}
                  {formData.healthcareProvince === 'Other' && (
                    <div className="mt-6">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Specify Your Province/Territory *
                      </label>
                      <input
                        type="text"
                        value={otherProvince}
                        onChange={handleOtherProvinceChange}
                        required
                        className="w-full px-4 py-3 border border-sky-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-gray-700 focus:border-sky-500 transition-colors"
                        placeholder="Enter your province or territory"
                      />
                    </div>
                  )}
                </div>

                {/* Appointment Details Section */}
                <div className="bg-white rounded-xl border border-gray-200 p-6">
                  <div className="flex items-center mb-6">
                    <div className="w-8 h-8 bg-sky-100 rounded-lg flex items-center justify-center mr-3">
                      <svg className="w-4 h-4 text-sky-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900">Appointment Details</h3>
                  </div>
                  
                  <div className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Reason for Appointment *
                      </label>
                      <textarea
                        name="reason"
                        value={formData.reason}
                        onChange={handleInputChange}
                        required
                        rows="4"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-gray-700 focus:border-sky-500 transition-colors"
                        placeholder="Please describe the reason for your visit in detail..."
                      />
                    </div>
                  </div>
                </div>

                {/* Form Actions */}
                <div className="pt-6 border-t border-slate-200">
                  <div className="flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="px-6 py-3 text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors font-semibold text-sm flex items-center justify-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                      Back to Time Selection
                    </button>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <button
                        type="button"
                        onClick={resetForm}
                        className="px-6 py-3 text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors font-semibold text-sm flex items-center justify-center gap-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={loading}
                        className="px-7 py-3 bg-sky-600 text-white rounded-xl hover:bg-sky-700 transition-colors font-semibold text-sm shadow-sm hover:shadow disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        {loading ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                            Processing...
                          </>
                        ) : (
                          <>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                            </svg>
                            Confirm Appointment
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* Step 4: Confirmation */}
          {step === 4 && (
            <div className="text-center py-6 sm:py-8">
              <div className="w-16 h-16 sm:w-20 sm:h-20 bg-emerald-50 border border-emerald-200 rounded-full flex items-center justify-center mx-auto mb-5 shadow-sm">
                <svg className="w-9 h-9 sm:w-10 sm:h-10 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">Appointment Confirmed!</h2>
              <p className="text-slate-600 text-sm sm:text-base mb-8 max-w-xl mx-auto">
                Your appointment has been successfully booked. You will receive a confirmation email shortly with your visit details.
              </p>

              {/* Appointment Card */}
              <div className="bg-gradient-to-br from-sky-50/80 to-white rounded-2xl p-6 sm:p-8 max-w-2xl mx-auto mb-8 border border-sky-200/80 shadow-sm text-left">
                <h3 className="font-bold text-slate-900 text-lg mb-5 pb-3 border-b border-sky-100">Appointment Details</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Date &amp; Time</p>
                      <p className="font-semibold text-slate-900 text-sm">
                        {selectedDate && formatDateDisplay(selectedDate)}
                        {selectedDate && selectedTime ? ' · ' : ''}
                        <span className="text-sky-700">{selectedTime}</span>
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Patient</p>
                      <p className="font-semibold text-slate-900 text-sm">{formData.firstName} {formData.lastName}</p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Healthcare Number</p>
                      <p className="font-semibold text-slate-900 text-sm">{formData.healthcareNumber}</p>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Healthcare Province</p>
                      <p className="font-semibold text-slate-900 text-sm">
                        {formData.healthcareProvince === 'Other' ? otherProvince : formData.healthcareProvince}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Reason for Visit</p>
                      <p className="font-semibold text-slate-900 text-sm">{formData.reason}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-5 border-t border-sky-100 flex items-center gap-2 text-sm text-slate-700">
                  <svg className="w-4 h-4 text-sky-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  </svg>
                  <span>
                    <strong>St Mary Rideau Family Clinic</strong> • 158 Rideau Street, Ottawa, K1N 5X6
                  </span>
                </div>
              </div>

              {/* Next Steps */}
              <div className="max-w-2xl mx-auto mb-8 text-left">
                <h4 className="font-bold text-slate-900 text-base mb-3 text-center">Next Steps &amp; Important Information</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      icon: (
                        <svg className="w-5 h-5 text-sky-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                      ),
                      text: 'Check your email for confirmation',
                    },
                    {
                      icon: (
                        <svg className="w-5 h-5 text-sky-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      ),
                      text: 'Arrive 15 minutes before your appointment',
                    },
                    {
                      icon: (
                        <svg className="w-5 h-5 text-sky-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0" />
                        </svg>
                      ),
                      text: 'Bring your healthcare card and photo ID',
                    },
                    {
                      icon: (
                        <svg className="w-5 h-5 text-sky-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                        </svg>
                      ),
                      text: 'Bring your provincial healthcare information',
                    },
                  ].map((item, index) => (
                    <div key={index} className="flex items-center gap-3 p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl">
                      <div className="w-9 h-9 bg-white rounded-lg border border-sky-100 flex items-center justify-center shrink-0 shadow-sm">
                        {item.icon}
                      </div>
                      <p className="text-sm font-medium text-slate-700">{item.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-7 py-3 bg-sky-600 text-white rounded-xl hover:bg-sky-700 transition-colors font-semibold text-sm shadow-sm hover:shadow flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  Book Another Appointment
                </button>
                <Link
                  href="/"
                  className="px-7 py-3 bg-white text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors font-semibold text-sm flex items-center justify-center"
                >
                  Return to Home
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
    </div>
  );
}
