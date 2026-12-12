const express = require("express");
const router = express.Router();
const PDFDocument = require("pdfkit");
const XLSX = require("xlsx");
const multer = require("multer");
const csv = require("csv-parser");
const fs = require("fs");
const upload = multer({ dest: "uploads/" });

const prisma = require("../models/prismaClient"); 
const {
  getUserExpenses,
  createExpense,
  findExpenseById,
  updateExpense,
  deleteExpense,
  recoverExpense,
  getDeletedExpenses,
  hardDeleteAllDeletedExpenses,
  recoverAllDeletedExpenses
} = require("../models/Expense.model");

const { authenticateToken } = require("../middleware/auth.middleware");
const { evaluateBudgetNotifications } = require('../services/notification.service');

// =======================
// GET all expenses for logged-in user (filters applied)
// =======================
router.get("/", authenticateToken, async (req, res) => {
  try {
    const { startDate, endDate, category } = req.query;

    let expenses = await getUserExpenses(req.user.id);

    if (category && category !== "all") {
      expenses = expenses.filter((exp) => exp.category?.name === category);
    }
    if (startDate)
      expenses = expenses.filter((exp) => new Date(exp.date) >= new Date(startDate));
    if (endDate)
      expenses = expenses.filter((exp) => new Date(exp.date) <= new Date(endDate));

    res.status(200).json(expenses);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch expenses" });
  }
});

// =======================
// GET expense history by userId (with optional deleted)
// =======================

router.get("/history/:userId", authenticateToken, async (req, res) => {
  const userId = parseInt(req.params.userId);

  if (userId !== req.user.id) {
    return res.status(403).json({ error: "Forbidden" });
  }

  try {
    const expenses = await getUserExpenses(userId); // use model function
    res.status(200).json(expenses);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch expense history" });
  }
});

router.get("/deleted", authenticateToken, async (req, res) => {
  const userId = req.user.id;
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const allIds = req.query.allIds === "true"; // check query

  try {
    if (allIds) {
      // Return ONLY IDs for "select all across pages"
      const expenses = await prisma.expense.findMany({
        where: { userId, deletedAt: { not: null } },
        select: { id: true }, // only ID
      });
      return res.json({ expenses });
    }

    // Otherwise, normal paginated deleted expenses
    const result = await getDeletedExpenses(userId, page, limit);
    res.json(result);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch deleted expenses" });
  }
});

// =======================
// CREATE expense
// =======================
router.post("/", authenticateToken, async (req, res) => {
  const { categoryId, amount, description, date } = req.body;

  if (!amount || Number(amount) <= 0) {
    return res.status(400).json({ error: "Amount must be greater than 0" });
  }

  try {
    const expense = await createExpense(
      req.user.id,
      parseInt(categoryId),
      parseFloat(amount),
      description || "",
      date ? new Date(date) : new Date()
    );

    // ✅ evaluate AFTER insert so it includes this new expense
    try {
      await evaluateBudgetNotifications(req.user.id);
    } catch (e) {
      console.warn("Notification evaluate failed:", e.message);
    }

    return res.status(201).json(expense);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Failed to create expense" });
  }
});

router.get("/:id", authenticateToken, async (req, res) => {
  const expense = await findExpenseById(Number(req.params.id));
  if (!expense || expense.userId !== req.user.id) {
    return res.status(404).json({ error: "Expense not found" });
  }
  res.json(expense);
});
// =======================
// UPDATE expense
// =======================
router.put("/:id", authenticateToken, async (req, res) => {
  try {
    const expense = await findExpenseById(Number(req.params.id));
    if (!expense || expense.userId !== req.user.id) {
      return res.status(404).json({ error: "Expense not found" });
    }
    const updated = await updateExpense(expense.id, req.body);
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Update failed" });
  }
});

// =======================
// DELETE (soft-delete) expense
// =======================
router.delete("/:id", authenticateToken, async (req, res) => {
  const id = Number(req.params.id);

  if (!id) {
    return res.status(400).json({ error: "Invalid expense ID" });
  }

  const expense = await findExpenseById(id);

  if (!expense || expense.userId !== req.user.id) {
    return res.status(404).json({ error: "Expense not found" });
  }

  if (expense.deletedAt) {
    return res.status(400).json({ error: "Expense already deleted" });
  }

  await deleteExpense(expense.id);
  res.json({ message: "Expense deleted (soft)" });
});


// =======================
// RECOVER soft-deleted expense
// =======================
router.post("/recover/:id", authenticateToken, async (req, res) => {
  const expense = await findExpenseById(Number(req.params.id));
  if (!expense || expense.userId !== req.user.id) {
    return res.status(404).json({ error: "Expense not found" });
  }

  if (!expense.deletedAt) {
    return res.status(400).json({ error: "Expense is not deleted" });
  }

  const recovered = await recoverExpense(expense.id);
  res.json({ message: "Expense recovered", expense: recovered });
});

// =======================
// EXPORT (PDF / CSV / EXCEL)
// =======================
// =======================
// EXPORT (PDF / CSV / EXCEL) — supports selected IDs
// =======================
router.get("/export", authenticateToken, async (req, res) => {
  try {
    const {
      format = "pdf",
      ids,
      category,
      startDate,
      endDate,
      minAmount,
      maxAmount
    } = req.query;

    let expenses = await getUserExpenses(req.user.id);

    // ✅ If specific IDs provided → export only selected
    if (ids) {
      const selectedIds = ids.split(",").map(id => Number(id));
      expenses = expenses.filter(e => selectedIds.includes(e.id));
    } 
    // ✅ Otherwise apply filters
    else {
      if (category)
        expenses = expenses.filter(e => e.category?.name === category);

      if (startDate)
        expenses = expenses.filter(e => new Date(e.date) >= new Date(startDate));

      if (endDate)
        expenses = expenses.filter(e => new Date(e.date) <= new Date(endDate));

      if (minAmount)
        expenses = expenses.filter(e => Number(e.amount) >= Number(minAmount));

      if (maxAmount)
        expenses = expenses.filter(e => Number(e.amount) <= Number(maxAmount));
    }

    // Sort newest first
    expenses.sort((a, b) => new Date(b.date) - new Date(a.date));

    // ================= PDF =================
    if (format === "pdf") {
      const doc = new PDFDocument({ margin: 30 });
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", "attachment; filename=expenses.pdf");
      doc.pipe(res);

      doc.fontSize(18).text("Expense Report", { align: "center" });
      doc.moveDown();

      expenses.forEach((e, i) => {
        const date = new Date(e.date).toLocaleDateString();
        const categoryName = e.category?.name || "Unknown";
        const amountValue = Number(e.amount).toFixed(2);
        doc.text(`${i + 1}. ${date} | ${categoryName} | $${amountValue} | ${e.description || ""}`);
      });

      doc.end();
    }

    // ================= CSV =================
    else if (format === "csv") {
      const headers = ["No", "Date", "Category", "Amount", "Description"];
      const rows = expenses.map((e, i) => {
        const date = new Date(e.date).toISOString().split("T")[0];
        const categoryName = e.category?.name || "Unknown";
        const amountValue = Number(e.amount).toFixed(2);
        const description = (e.description || "").replace(/,/g, ";");
        return [i + 1, date, categoryName, amountValue, description].join(",");
      });

      res.setHeader("Content-Type", "text/csv");
      res.setHeader("Content-Disposition", "attachment; filename=expenses.csv");
      res.send([headers.join(","), ...rows].join("\n"));
    }

    // ================= EXCEL =================
    else if (format === "excel") {
      const worksheetData = expenses.map((e, i) => ({
        No: i + 1,
        Date: new Date(e.date).toLocaleDateString(),
        Category: e.category?.name || "Unknown",
        Amount: Number(e.amount).toFixed(2),
        Description: e.description || "",
      }));

      const worksheet = XLSX.utils.json_to_sheet(worksheetData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Expenses");

      res.setHeader(
        "Content-Disposition",
        "attachment; filename=expenses.xlsx"
      );
      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );

      const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
      res.send(buffer);
    }

    else {
      res.status(400).json({ error: "Invalid export format" });
    }

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to export expenses" });
  }
});


// =======================
// SUMMARY by period (daily/weekly/monthly/yearly) - only non-deleted by default
// =======================
router.get("/summary/:period", authenticateToken, async (req, res) => {
  const validPeriods = ["daily", "weekly", "monthly", "yearly"];
  if (!validPeriods.includes(req.params.period)) {
    return res.status(400).json({ error: "Invalid period" });
  }

  try {
    const summary = await Expense.getSpendingSummary(req.user.id, req.params.period);
    res.json(summary);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch summary" });
  }
});

// HARD DELETE all deleted expenses for current user
router.delete("/deleted/all", authenticateToken, async (req, res) => {
  try {
    const deletedCount = await hardDeleteAllDeletedExpenses(req.user.id);

    res.json({ 
      message: `Deleted ${deletedCount} expenses permanently` 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete all expenses" });
  }
});

// POST /expense/deleted/all/recover
// RECOVER ALL deleted expenses
router.post("/deleted/all/recover", authenticateToken, async (req, res) => {
  try {
    const recoveredCount = await recoverAllDeletedExpenses(req.user.id);

    res.json({
      message: `Recovered ${recoveredCount} expenses successfully`,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to recover all expenses" });
  }
});


// POST /expense/deleted/recover-selected
router.post("/deleted/recover-selected", authenticateToken, async (req, res) => {
  const { ids } = req.body; // array of IDs
  if (!ids || !ids.length) return res.status(400).json({ error: "No IDs provided" });

  try {
    await prisma.expense.updateMany({
      where: { id: { in: ids }, userId: req.user.id },
      data: { deletedAt: null },
    });
    res.json({ message: `Recovered ${ids.length} expenses` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to recover expenses" });
  }
});

// DELETE /expense/deleted/delete-selected
router.delete("/deleted/delete-selected", authenticateToken, async (req, res) => {
  const { ids } = req.body;
  if (!ids || !ids.length) return res.status(400).json({ error: "No IDs provided" });

  try {
    const result = await prisma.expense.deleteMany({
      where: { id: { in: ids }, userId: req.user.id },
    });
    res.json({ message: `Deleted ${result.count} expenses` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to delete expenses" });
  }
});

// DELETE /expense/bulk-delete (soft delete multiple)
router.post("/bulk-delete", authenticateToken, async (req, res) => {
  const { ids } = req.body;

  if (!ids || !ids.length) {
    return res.status(400).json({ error: "No IDs provided" });
  }

  try {
    const result = await prisma.expense.updateMany({
      where: {
        id: { in: ids },
        userId: req.user.id,
        deletedAt: null // only active expenses
      },
      data: {
        deletedAt: new Date()
      }
    });

    res.json({
      message: `Soft-deleted ${result.count} expenses`
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Bulk delete failed" });
  }
});

// =======================
// IMPORT expenses from CSV
// =======================
router.post("/import/csv", authenticateToken, upload.single("file"), async (req, res) => {
  const userId = req.user.id;
  const filePath = req.file.path;

  const rows = [];
  let importedCount = 0;

  try {
    fs.createReadStream(filePath)
      .pipe(csv())
      .on("data", (row) => rows.push(row))
      .on("end", async () => {
  try {
    let skippedCount = 0;

    for (const row of rows) {
      const date = new Date(row.Date);
      const categoryName = row.Category?.trim();
      const amount = parseFloat(row.Amount);
      const description = row.Description?.trim() || "";

      // validation
      if (!categoryName || isNaN(amount) || isNaN(date.getTime())) {
        skippedCount++;
        continue;
      }

      // find or create category
      let category = await prisma.category.findFirst({
        where: { name: categoryName, userId }
      });

      if (!category) {
        category = await prisma.category.create({
          data: { name: categoryName, userId }
        });
      }

      // ⭐ DUPLICATE CHECK
      const existingExpense = await prisma.expense.findFirst({
        where: {
          userId,
          categoryId: category.id,
          amount,
          description,
          date
        }
      });

      if (existingExpense) {
        skippedCount++;
        continue;
      }

      // create expense
      await prisma.expense.create({
        data: {
          userId,
          categoryId: category.id,
          amount,
          description,
          date
        }
      });

      importedCount++;
    }

    fs.unlinkSync(filePath);

    res.json({
      message: `Imported ${importedCount} expenses. Skipped ${skippedCount} duplicates or invalid rows.`
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Import processing failed" });
  }
});


  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "CSV import failed" });
  }
});

module.exports = router;