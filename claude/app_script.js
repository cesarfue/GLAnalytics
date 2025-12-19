const CONFIG = {
  API_URL: "https://asso-0a84f98479.paheko.cloud/api",
  API_USER: "uicviss4fu",
  API_PASSWORD: "5vJ5iDgR3IKwG0wMRKHag",
  ID_YEAR: 1,
  BANK_ACCOUNT: "512A",

  COL_COMPLETED: 1,
  COL_DATE: 2,
  COL_BALANCE: 3,
  COL_INCOME: 4,
  COL_EXPENSE: 5,
  COL_CATEGORY: 6,
  COL_PROJECT: 7,
  COL_LABEL: 8,
  COL_COMMENT: 9,
  COL_REFERENCE: 10,
  COL_MONTH: 11,
};

const PROJECT_MAP = {
  "2024 EFG": 3,
  2025: 6,
  "2025 Fulgurances": 1,
  "2025 Chatoyantes": 2,
  "2025 AGUA": 13,
  "2025 Crowdfunding": 9,
  "2025 Campagne d'adhésions": 8,
};

function atEdit(e) {
  const sheet = e.source.getActiveSheet();
  const row = e.range.getRow();
  const col = e.range.getColumn();

  if (row === 2) return;
  if (row === 1 && col === CONFIG.COL_COMPLETED) {
    const isChecked = e.value === "TRUE" || e.value === true;
    if (isChecked) {
      addNewTransaction(sheet);
      return;
    }
  }

  if (row >= 3 && col === CONFIG.COL_COMPLETED) {
    const isChecked = e.value === "TRUE" || e.value === true;
    if (isChecked) {
      try {
        postTransaction(sheet, row);
      } catch (error) {}
    }
  }
}
function addNewTransaction(sheet) {
  const rowData = sheet.getRange(1, 1, 1, CONFIG.COL_MONTH).getValues()[0];
  sheet.insertRowBefore(4);
  const newRow = sheet.getRange(4, 1, 1, CONFIG.COL_MONTH);
  newRow.setValues([rowData]);
  sheet.getRange(4, 1).setValue(false);
  newRow.setBackground("white");
  sheet
    .getRange(4, CONFIG.COL_MONTH)
    .setFormula("=DATE(YEAR($B4), MONTH($B4), 1)");
  sheet
    .getRange(4, CONFIG.COL_BALANCE)
    .setFormula(
      '=IF(INDIRECT("C"&(ROW()-1))="Balance", $C$2, INDIRECT("C"&(ROW()-1))) + INDIRECT("D"&ROW()) - INDIRECT("E"&ROW())',
    );

  sheet.getRange(1, 1).setValue(false);
  sheet.getRange(1, CONFIG.COL_INCOME, 1, CONFIG.COL_CATEGORY).clearContent();
  sheet.getRange(1, CONFIG.COL_LABEL, 1, CONFIG.COL_REFERENCE).clearContent();
  sortAndHideCompleted(sheet);
}

function postTransaction(sheet, row) {
  const date = sheet.getRange(row, CONFIG.COL_DATE).getValue();
  const income = sheet.getRange(row, CONFIG.COL_INCOME).getValue() || 0;
  const expense = sheet.getRange(row, CONFIG.COL_EXPENSE).getValue() || 0;
  const category = sheet.getRange(row, CONFIG.COL_CATEGORY).getValue();
  const project = sheet.getRange(row, CONFIG.COL_PROJECT).getValue();
  const label = sheet.getRange(row, CONFIG.COL_LABEL).getValue();
  const reference = sheet.getRange(row, CONFIG.COL_REFERENCE).getValue();
  const comment = sheet.getRange(row, CONFIG.COL_COMMENT).getValue();

  if (!label) {
    throw new Error("Label is required");
  }
  if (income === 0 && expense === 0) {
    throw new Error("Amount is required");
  }
  if (income > 0 && expense > 0) {
    throw new Error("Transaction cannot have both income and expense");
  }

  const accountMatch = category.toString().match(/^(\d+)/);
  if (!accountMatch) {
    throw new Error("Invalid category format");
  }
  const accountNumber = accountMatch[1];

  const type = income > 0 ? "REVENUE" : "EXPENSE";
  const amount = income > 0 ? income : expense;

  let dateStr;
  if (date instanceof Date) {
    dateStr = Utilities.formatDate(
      date,
      Session.getScriptTimeZone(),
      "yyyy-MM-dd",
    );
  } else {
    dateStr = date.toString();
  }

  const auth = Utilities.base64Encode(
    CONFIG.API_USER + ":" + CONFIG.API_PASSWORD,
  );

  const options = {
    method: "post",
    contentType: "application/x-www-form-urlencoded",
    payload: {
      id_year: CONFIG.ID_YEAR,
      label: label,
      date: dateStr,
      type: type,
      amount: amount,
      debit: type === "EXPENSE" ? accountNumber : CONFIG.BANK_ACCOUNT,
      credit: type === "REVENUE" ? accountNumber : CONFIG.BANK_ACCOUNT,
      reference: reference ? reference.toString() : "",
      notes: comment ? comment.toString() : "",
      id_project: project ? PROJECT_MAP[project] : "",
      payment_reference: reference ? reference.toString() : "",
    },
    headers: {
      Authorization: "Basic " + auth,
    },
    muteHttpExceptions: true,
  };

  const response = UrlFetchApp.fetch(
    CONFIG.API_URL + "/accounting/transaction",
    options,
  );
  const responseCode = response.getResponseCode();
  const responseText = response.getContentText();

  if (responseCode !== 200 && responseCode !== 201) {
    throw new Error("API Error (" + responseCode + "): " + responseText);
  }

  const currentBalance = sheet.getRange("C1").getValue() || 0;
  const newBalance = currentBalance + (income > 0 ? income : -expense);
  sheet.getRange("C1").setValue(newBalance);

  SpreadsheetApp.getActiveSpreadsheet().toast(
    "Transaction posted successfully",
    "Success",
    3,
  );
  sortAndHideCompleted(sheet);
}

function sortAndHideCompleted(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 4) return;

  const headerRow = 3;
  const numRows = lastRow - headerRow;
  const numCols = sheet.getLastColumn();

  if (sheet.getFilter()) {
    sheet.getFilter().remove();
  }

  const range = sheet.getRange(headerRow, 1, numRows + 1, numCols);
  const filter = range.createFilter();

  const criteria = SpreadsheetApp.newFilterCriteria()
    .setHiddenValues([true])
    .build();
  filter.sort(CONFIG.COL_COMPLETED, true);
  filter.setColumnFilterCriteria(CONFIG.COL_COMPLETED, criteria);
  filter.sort(CONFIG.COL_DATE, true);
}

function testAPI() {
  const auth = Utilities.base64Encode(
    CONFIG.API_USER + ":" + CONFIG.API_PASSWORD,
  );

  const options = {
    method: "get",
    headers: {
      Authorization: "Basic " + auth,
    },
    muteHttpExceptions: true,
  };

  try {
    const response = UrlFetchApp.fetch(CONFIG.API_URL + "/config", options);
    const responseCode = response.getResponseCode();

    if (responseCode === 200) {
      SpreadsheetApp.getUi().alert("API connection successful");
    } else {
      SpreadsheetApp.getUi().alert(
        "Connection error: " + responseCode + "\n" + response.getContentText(),
      );
    }
  } catch (error) {
    SpreadsheetApp.getUi().alert("Error: " + error.message);
  }
}
