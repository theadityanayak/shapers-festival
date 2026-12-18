/* =========================================================================
   Shapers Festival — RSVP form
   -------------------------------------------------------------------------
   Plain browser JavaScript, no build step, no framework.

   THE ONLY PLACE A BACKEND NEEDS TO BE CONNECTED is the block marked
   "BACKEND WIRING POINT" below. Nothing else in this file posts anywhere,
   and nothing fakes a successful submission: while RSVP_ENDPOINT is empty
   the form tells the visitor that RSVPs are not being collected yet and
   points them at the hub's email instead.
   ========================================================================= */
(function () {
  'use strict';

  /* ===================== BACKEND WIRING POINT ============================
     Set RSVP_ENDPOINT to the URL that should receive RSVPs. It gets a
     POST with JSON:

       { "name": "Aditya Nayak",
         "phone": "+919876543210",
         "familyMembers": 3,
         "otherGuests": 0,
         "submittedAt": "2026-12-17T01:40:00.000Z",
         "page": "https://shapersfestival.example/" }

     Any 2xx counts as saved. Anything else (or a network failure) is shown
     to the visitor as a retry message. Works with a serverless function,
     a form service such as Formspree, or a Google Apps Script web app.
     ===================================================================== */
  var RSVP_ENDPOINT = 'https://script.google.com/macros/s/AKfycby3Z-Ky8g5Kf2wdEplGy_C6P7bjl0GWdBdv8FhxJUWp2-XB_NgYc5ic6fEJEW38jviGhA/exec';

  var RSVP_FALLBACK_EMAIL = 'globalshapersbhubaneswar@gmail.com';

  /**
   * Send one RSVP. Resolves when the backend has it, rejects otherwise.
   * @param {{name: string, phone: string, familyMembers: number, otherGuests: number}} payload
   * @returns {Promise<void>}
   */
  function submitRSVP(payload) {
    if (!RSVP_ENDPOINT) {
      return Promise.reject(new Error('NO_ENDPOINT'));
    }
    return fetch(RSVP_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        name: payload.name,
        phone: payload.phone,
        familyMembers: payload.familyMembers,
        otherGuests: payload.otherGuests,
        submittedAt: new Date().toISOString(),
        page: window.location.href
      })
    }).then(function (res) {
      if (!res.ok) {
        throw new Error('HTTP ' + res.status);
      }
    });
  }
  /* =================== END BACKEND WIRING POINT ========================= */


  /* ----------------------------- validation ----------------------------- */

  var NAME_MIN = 2;
  var NAME_MAX = 80;

  function validateName(raw) {
    var value = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!value) {
      return { ok: false, value: value, message: 'Please enter your name.' };
    }
    if (value.length < NAME_MIN) {
      return { ok: false, value: value, message: 'That looks too short. Please enter your full name.' };
    }
    if (value.length > NAME_MAX) {
      return { ok: false, value: value, message: 'Please keep the name under ' + NAME_MAX + ' characters.' };
    }
    if (!/[A-Za-z\u00C0-\u024F\u0900-\u097F]/.test(value)) {
      return { ok: false, value: value, message: 'Please enter a name, not just numbers or symbols.' };
    }
    return { ok: true, value: value, message: '' };
  }

  function validatePhone(raw) {
    var typed = String(raw || '').trim();
    if (!typed) {
      return { ok: false, value: '', message: 'Please enter your phone number.' };
    }
    if (/[^\d+\s().-]/.test(typed)) {
      return { ok: false, value: '', message: 'Use digits only, with an optional + for the country code.' };
    }
    var digits = typed.replace(/[^\d+]/g, '');

    // +91 / 91 / 0 prefix, then a 10-digit Indian mobile number
    var local = digits.replace(/^\+?91/, '').replace(/^0/, '');
    if (/^[6-9]\d{9}$/.test(local)) {
      return { ok: true, value: '+91' + local, message: '' };
    }
    // any other country, given with a +country code
    if (/^\+\d{8,15}$/.test(digits)) {
      return { ok: true, value: digits, message: '' };
    }
    return {
      ok: false,
      value: '',
      message: 'Enter a 10-digit mobile number, or the full number with its country code.'
    };
  }


  function validateGuestCount(raw) {
    var value = String(raw == null ? '' : raw).trim();
    if (!value) {
      return { ok: false, value: '', message: 'Enter 0 if there are none.' };
    }
    var count = Number(value);
    if (!Number.isSafeInteger(count) || count < 0) {
      return { ok: false, value: '', message: 'Enter a whole number of 0 or more.' };
    }
    return { ok: true, value: count, message: '' };
  }

  /* ------------------------------- the UI ------------------------------- */

  var form = document.getElementById('rsvp-form');
  if (!form) { return; }

  var nameInput = document.getElementById('rsvp-name');
  var phoneInput = document.getElementById('rsvp-phone');
  var familyInput = document.getElementById('rsvp-family');
  var otherGuestsInput = document.getElementById('rsvp-other-guests');
  var nameField = nameInput.closest('.field');
  var phoneField = phoneInput.closest('.field');
  var familyField = familyInput.closest('.field');
  var otherGuestsField = otherGuestsInput.closest('.field');
  var nameError = document.getElementById('rsvp-name-error');
  var phoneError = document.getElementById('rsvp-phone-error');
  var familyError = document.getElementById('rsvp-family-error');
  var otherGuestsError = document.getElementById('rsvp-other-guests-error');
  var status = document.getElementById('rsvp-status');
  var submit = document.getElementById('rsvp-submit');
  var done = document.getElementById('rsvp-done');
  var doneTitle = document.getElementById('rsvp-done-title');
  var doneBody = document.getElementById('rsvp-done-body');

  function setError(field, errorEl, input, message) {
    if (message) {
      field.classList.add('has-error');
      input.setAttribute('aria-invalid', 'true');
      errorEl.textContent = message;
      errorEl.hidden = false;
    } else {
      field.classList.remove('has-error');
      input.removeAttribute('aria-invalid');
      errorEl.textContent = '';
      errorEl.hidden = true;
    }
  }

  function setStatus(message, isError) {
    status.textContent = '';
    if (!message) {
      status.classList.remove('is-error');
      return;
    }
    status.classList.toggle('is-error', !!isError);
    if (typeof message === 'string') {
      status.textContent = message;
    } else {
      status.appendChild(message);
    }
  }

  function notConnectedNotice() {
    var frag = document.createDocumentFragment();
    frag.appendChild(document.createTextNode('RSVPs are not being collected on this page yet. Please write to '));
    var link = document.createElement('a');
    link.href = 'mailto:' + RSVP_FALLBACK_EMAIL;
    link.textContent = RSVP_FALLBACK_EMAIL;
    frag.appendChild(link);
    frag.appendChild(document.createTextNode(' and the team will add you to the list.'));
    return frag;
  }

  function showDone(name) {
    var first = name.split(' ')[0];
    doneTitle.textContent = "You're on the list, " + first + '.';
    doneBody.textContent = "We'll be in touch before 29 December. See you at Govt ITI Bhubaneswar.";
    form.hidden = true;
    done.hidden = false;
    done.focus();
  }

  [ [nameInput, nameField, nameError, validateName],
    [phoneInput, phoneField, phoneError, validatePhone],
    [familyInput, familyField, familyError, validateGuestCount],
    [otherGuestsInput, otherGuestsField, otherGuestsError, validateGuestCount] ].forEach(function (row) {
    var input = row[0], field = row[1], errorEl = row[2], validate = row[3];
    input.addEventListener('input', function () {
      if (field.classList.contains('has-error')) {
        setError(field, errorEl, input, validate(input.value).message);
      }
    });
    input.addEventListener('blur', function () {
      if (input.value.trim()) {
        setError(field, errorEl, input, validate(input.value).message);
      }
    });
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    var name = validateName(nameInput.value);
    var phone = validatePhone(phoneInput.value);
    var familyMembers = validateGuestCount(familyInput.value);
    var otherGuests = validateGuestCount(otherGuestsInput.value);

    setError(nameField, nameError, nameInput, name.message);
    setError(phoneField, phoneError, phoneInput, phone.message);
    setError(familyField, familyError, familyInput, familyMembers.message);
    setError(otherGuestsField, otherGuestsError, otherGuestsInput, otherGuests.message);
    setStatus('', false);

    if (!name.ok || !phone.ok || !familyMembers.ok || !otherGuests.ok) {
      (name.ok ? (phone.ok ? (familyMembers.ok ? otherGuestsInput : familyInput) : phoneInput) : nameInput).focus();
      return;
    }

    submit.disabled = true;
    submit.textContent = 'Sending…';

    submitRSVP({ name: name.value, phone: phone.value, familyMembers: familyMembers.value, otherGuests: otherGuests.value })
      .then(function () {
        showDone(name.value);
      })
      .catch(function (error) {
        submit.disabled = false;
        submit.textContent = 'Send my RSVP';
        if (error && error.message === 'NO_ENDPOINT') {
          setStatus(notConnectedNotice(), true);
        } else {
          setStatus('That did not go through. Please try again, or write to ' +
            RSVP_FALLBACK_EMAIL + '.', true);
        }
      });
  });
})();
