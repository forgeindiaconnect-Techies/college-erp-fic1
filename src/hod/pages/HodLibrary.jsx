import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Book,
  Search,
  Library,
  TrendingUp,
  Users,
  BookOpen,
  Clock,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Bookmark,
  Calendar,
  Layers,
  Barcode,
  RotateCcw,
  IndianRupee,
  MapPin,
  Check,
  X,
  ShieldCheck,
  AlertCircle,
  GraduationCap,
  Filter,
  Eye,
  FileCheck,
  Briefcase,
  UserCheck,
  Award
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';
import {
  getLibraryBooks,
  getAllLibraryTransactions,
  issueLibraryBook,
  rejectLibraryRequest,
  getStudents,
  getStaff,
  getAllStaff,
  getLibraryBorrowers,
  getLibraryReturnRequests,
  approveLibraryReturnRequest,
  rejectLibraryReturnRequest,
  getLibraryReservations,
  approveLibraryReservation,
  rejectLibraryReservation,
  getLibraryClearanceRequests,
  getMyLibraryTransactions,
  getMyLibraryReturnRequests,
  requestLibraryBook,
  createLibraryReturnRequest,
  returnLibraryBook
} from '../../api';
import './HodLibrary.css';

const DEFAULT_TREND = [
  { month: 'Jan', borrows: 12 },
  { month: 'Feb', borrows: 19 },
  { month: 'Mar', borrows: 28 },
  { month: 'Apr', borrows: 35 },
  { month: 'May', borrows: 31 },
  { month: 'Jun', borrows: 42 }
];

const matchesDepartment = (dept1, dept2) => {
  if (!dept1 || !dept2) return false;
  if (dept1 === 'All' || dept2 === 'All') return true;
  const d1 = String(dept1).trim().toLowerCase();
  const d2 = String(dept2).trim().toLowerCase();
  if (d1 === d2 || d1.includes(d2) || d2.includes(d1)) return true;

  const ALIAS_GROUPS = [
    ['computer science', 'cse', 'cs', 'computer science engineering', 'computer science & engineering'],
    ['information technology', 'it', 'infotech'],
    ['electronics & comm.', 'electronics & communication engineering', 'electronics', 'ece', 'ec'],
    ['electrical & electronics', 'electrical & electronics engineering', 'electrical engg.', 'electrical', 'eee', 'ee'],
    ['mechanical engg.', 'mechanical engineering', 'mechanical', 'mech', 'me'],
    ['civil engineering', 'civil engg.', 'civil', 'civ'],
    ['artificial intelligence & data science', 'artificial intelligence', 'ai & ds', 'aids', 'data science'],
    ['artificial intelligence & machine learning', 'aiml', 'machine learning'],
    ['cyber security', 'cyber', 'cybersecurity'],
    ['biomedical engineering', 'biomedical', 'bme'],
    ['bachelor of computer app.', 'bca', 'computer application', 'computer applications'],
    ['master of business admin.', 'mba', 'business administration', 'management']
  ];

  for (const group of ALIAS_GROUPS) {
    const m1 = group.some(alias => d1 === alias || d1.includes(alias) || alias.includes(d1));
    const m2 = group.some(alias => d2 === alias || d2.includes(alias) || alias.includes(d2));
    if (m1 && m2) return true;
  }

  return false;
};

const HodLibrary = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [circulationSearch, setCirculationSearch] = useState('');
  const [staffCirculationSearch, setStaffCirculationSearch] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [activeTab, setActiveTab] = useState('Department Catalog');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [circulationStatus, setCirculationStatus] = useState('All');
  const [staffCirculationStatus, setStaffCirculationStatus] = useState('All');
  const [catalogScope, setCatalogScope] = useState('department'); // 'department' | 'all'
  const [circulationScope, setCirculationScope] = useState('department'); // 'department' | 'all'
  const [staffCirculationScope, setStaffCirculationScope] = useState('department'); // 'department' | 'all'

  const [books, setBooks] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [students, setStudents] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [returnRequests, setReturnRequests] = useState([]);
  const [clearances, setClearances] = useState([]);
  const [processingId, setProcessingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [feedbackMsg, setFeedbackMsg] = useState(null);

  // HOD Personal Borrowing State
  const [myTransactions, setMyTransactions] = useState([]);
  const [myReturnRequests, setMyReturnRequests] = useState([]);
  const [myBorrowSearch, setMyBorrowSearch] = useState('');
  const [myBorrowStatus, setMyBorrowStatus] = useState('All'); // 'All' | 'Active' | 'Returned' | 'Pending'
  const [requestingBookId, setRequestingBookId] = useState(null);
  const [returningTxId, setReturningTxId] = useState(null);

  const hodSession = useMemo(() => {
    try {
      return JSON.parse(sessionStorage.getItem('hod_session') || '{}');
    } catch {
      return {};
    }
  }, []);
  const hodDept = hodSession.department || hodSession.dept || '';

  const fetchLibraryData = async () => {
    try {
      setLoading(true);

      const [booksRes, txRes, resRes, stdRes, staffRes, borrowersRes, returnRes, clearanceRes, myTxRes, myReturnRes] = await Promise.all([
        getLibraryBooks().catch(() => ({ data: [] })),
        getAllLibraryTransactions().catch(() => ({ data: [] })),
        getLibraryReservations().catch(() => ({ data: [] })),
        getStudents().catch(() => ({ data: [] })),
        getAllStaff ? getAllStaff().catch(() => ({ data: [] })) : getStaff().catch(() => ({ data: [] })),
        getLibraryBorrowers().catch(() => ({ data: [] })),
        getLibraryReturnRequests().catch(() => ({ data: [] })),
        getLibraryClearanceRequests().catch(() => ({ data: [] })),
        getMyLibraryTransactions().catch(() => ({ data: [] })),
        getMyLibraryReturnRequests().catch(() => ({ data: [] }))
      ]);

      const rawBooks = Array.isArray(booksRes.data) ? booksRes.data : [];
      const rawTx = Array.isArray(txRes.data) ? txRes.data : [];
      const rawRes = Array.isArray(resRes.data) ? resRes.data : [];
      const rawStd = Array.isArray(stdRes.data)
        ? stdRes.data
        : Array.isArray(stdRes.data?.students)
        ? stdRes.data.students
        : [];
      const rawStaff = Array.isArray(staffRes.data) ? staffRes.data : [];
      const rawBorrowers = Array.isArray(borrowersRes.data) ? borrowersRes.data : [];
      const rawReturn = Array.isArray(returnRes.data) ? returnRes.data : [];
      const rawClearance = Array.isArray(clearanceRes.data) ? clearanceRes.data : [];

      // Combine student registries deduplicating by ID/rollNo
      const studentMap = new Map();
      rawBorrowers.forEach((b) => {
        const id = b.id || b.studentId || b.referenceId || b.rollNo || (b._id ? String(b._id) : null);
        if (id) studentMap.set(String(id), { ...b, id });
      });
      rawStd.forEach((s) => {
        const id = s.id || s.studentId || s.referenceId || s.rollNo || (s._id ? String(s._id) : null);
        if (id) {
          const existing = studentMap.get(String(id)) || {};
          studentMap.set(String(id), { ...existing, ...s, id });
        }
      });
      const combinedStudents = Array.from(studentMap.values());

      setBooks(rawBooks);
      setTransactions(rawTx);
      setReservations(rawRes);
      setStudents(combinedStudents);
      setStaffList(rawStaff);
      setReturnRequests(rawReturn);
      setClearances(rawClearance);
      setMyTransactions(Array.isArray(myTxRes?.data) ? myTxRes.data : []);
      setMyReturnRequests(Array.isArray(myReturnRes?.data) ? myReturnRes.data : []);
    } catch (err) {
      console.error('Failed to load library data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLibraryData();
  }, []);

  const handleRequestBook = async (book) => {
    try {
      const bId = book._id || book.id;
      setRequestingBookId(bId);
      const res = await requestLibraryBook({ bookId: bId });
      const msg = res?.data?.message || `Book request for "${book.title}" submitted to central library successfully! Waiting for librarian approval.`;
      setFeedbackMsg({
        type: 'success',
        text: msg
      });
      await fetchLibraryData();
    } catch (err) {
      console.error('HOD request book error:', err);
      setFeedbackMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to submit book request.'
      });
    } finally {
      setRequestingBookId(null);
    }
  };

  const handleReturnMyBook = async (tx) => {
    try {
      setReturningTxId(tx._id);
      try {
        await createLibraryReturnRequest(tx._id);
      } catch (reqErr) {
        await returnLibraryBook(tx._id);
      }
      setFeedbackMsg({
        type: 'success',
        text: `Return request submitted for "${tx.bookId?.title || 'Book'}". Please deposit the physical copy at the central library desk.`
      });
      await fetchLibraryData();
    } catch (err) {
      console.error('HOD return book error:', err);
      setFeedbackMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to submit return request.'
      });
    } finally {
      setReturningTxId(null);
    }
  };

  const isBookRequestedByHod = (bookId) => {
    const rawTargetId = String(bookId || '').trim();
    if (!rawTargetId) return false;

    // Check myTransactions
    const inTx = myTransactions.some(tx => {
      const bId = String(tx.bookId?._id || tx.bookId || tx.bookId?.id || '');
      const bCode = String(tx.bookId?.bookId || '');
      const matchBook = (bId && bId === rawTargetId) || (bCode && bCode === rawTargetId);
      return matchBook && ['Pending', 'Approved', 'Reserved', 'Issued', 'Overdue'].includes(tx.status);
    });
    if (inTx) return true;

    // Check reservations
    const userKeys = [
      String(hodSession.id || ''),
      String(hodSession._id || ''),
      String(hodSession.referenceId || ''),
      String(hodSession.email || ''),
      String(hodSession.name || '')
    ].filter(Boolean).map(s => s.toLowerCase());

    const inRes = reservations.some(r => {
      const bId = String(r.bookId?._id || r.bookId || r.bookId?.id || '');
      const bCode = String(r.bookId?.bookId || '');
      const matchBook = (bId && bId === rawTargetId) || (bCode && bCode === rawTargetId);
      const rUid = String(r.userId || '').toLowerCase();
      const matchUser = userKeys.includes(rUid);
      return matchBook && (matchUser || r.userType === 'HOD') && ['Pending', 'Approved', 'Reserved', 'Issued'].includes(r.status);
    });

    return inRes;
  };

  const isMyReturnPending = (txId) => {
    return myReturnRequests.some(r => {
      const rTxId = r.transactionId?._id || r.transactionId;
      return (String(rTxId) === String(txId)) && r.status === 'Pending';
    });
  };

  const filteredMyTransactions = useMemo(() => {
    return myTransactions.filter(tx => {
      const title = (tx.bookId?.title || '').toLowerCase();
      const author = (tx.bookId?.author || '').toLowerCase();
      const s = myBorrowSearch.toLowerCase();
      const matchSearch = !myBorrowSearch || title.includes(s) || author.includes(s) || String(tx.status || '').toLowerCase().includes(s);

      const status = String(tx.status || '').toLowerCase();
      const returnPending = isMyReturnPending(tx._id);
      let matchFilter = true;
      if (myBorrowStatus === 'Active') {
        matchFilter = ['issued', 'overdue'].includes(status) && !returnPending;
      } else if (myBorrowStatus === 'Returned') {
        matchFilter = status === 'returned' || Boolean(tx.returnDate);
      } else if (myBorrowStatus === 'Pending') {
        matchFilter = ['pending', 'approved', 'reserved'].includes(status) || returnPending;
      }

      return matchSearch && matchFilter;
    });
  }, [myTransactions, myReturnRequests, myBorrowSearch, myBorrowStatus]);

  const handleApproveRequest = async (item) => {
    try {
      setProcessingId(item._id);
      await approveLibraryReservation(item._id);
      setFeedbackMsg({ type: 'success', text: 'Book request approved successfully.' });
      await fetchLibraryData();
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Failed to approve request'
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleIssueRequest = async (id) => {
    try {
      setProcessingId(id);
      await issueLibraryBook(id);
      setFeedbackMsg({ type: 'success', text: 'Book issued successfully.' });
      await fetchLibraryData();
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Failed to issue book'
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleRejectRequest = async (id) => {
    try {
      setProcessingId(id);
      try {
        await rejectLibraryReservation(id);
      } catch {
        await rejectLibraryRequest(id);
      }
      setFeedbackMsg({ type: 'success', text: 'Book request rejected.' });
      await fetchLibraryData();
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Failed to reject request'
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleApproveReturn = async (id) => {
    try {
      setProcessingId(id);
      await approveLibraryReturnRequest(id);
      setFeedbackMsg({ type: 'success', text: 'Book return approved and stock restored.' });
      await fetchLibraryData();
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Failed to approve return'
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleRejectReturn = async (id) => {
    try {
      setProcessingId(id);
      await rejectLibraryReturnRequest(id, 'Return rejected by Department HOD');
      setFeedbackMsg({ type: 'success', text: 'Return request rejected.' });
      await fetchLibraryData();
    } catch (err) {
      setFeedbackMsg({
        type: 'error',
        text: err.response?.data?.message || err.message || 'Failed to reject return'
      });
    } finally {
      setProcessingId(null);
    }
  };

  const getStudentObj = (userId) => {
    if (!userId) return null;
    const uidStr = String(userId).trim().toLowerCase();
    return students.find((s) => {
      const sId = String(s.id || '').trim().toLowerCase();
      const sRef = String(s.referenceId || '').trim().toLowerCase();
      const sStd = String(s.studentId || '').trim().toLowerCase();
      const sRoll = String(s.rollNo || '').trim().toLowerCase();
      const sMongo = String(s._id || '').trim().toLowerCase();
      const sEmail = String(s.email || '').trim().toLowerCase();
      return (
        (sId && sId === uidStr) ||
        (sRef && sRef === uidStr) ||
        (sStd && sStd === uidStr) ||
        (sRoll && sRoll === uidStr) ||
        (sMongo && sMongo === uidStr) ||
        (sEmail && sEmail === uidStr)
      );
    });
  };

  const getStaffObj = (userId) => {
    if (!userId) return null;
    const uidStr = String(userId).trim().toLowerCase();
    return staffList.find((s) => {
      const sId = String(s.id || '').trim().toLowerCase();
      const sStaffId = String(s.staffId || '').trim().toLowerCase();
      const sMongo = String(s._id || '').trim().toLowerCase();
      const sEmail = String(s.email || '').trim().toLowerCase();
      const sName = String(s.name || '').trim().toLowerCase();
      return (
        (sId && sId === uidStr) ||
        (sStaffId && sStaffId === uidStr) ||
        (sMongo && sMongo === uidStr) ||
        (sEmail && sEmail === uidStr) ||
        (sName && sName === uidStr)
      );
    });
  };

  const getStudentDisplay = (userId) => {
    const student = getStudentObj(userId);
    return {
      name: student?.name || student?.fullName || userId,
      details: `${student?.rollNo || student?.studentId || userId} • ${student?.dept || student?.department || 'Student'}`
    };
  };

  const getStaffDisplay = (userId) => {
    const staff = getStaffObj(userId);
    return {
      name: staff?.name || userId,
      details: `${staff?.id || staff?.staffId || userId} • ${staff?.designation || staff?.role || staff?.dept || 'Faculty Member'}`
    };
  };

  /* Filtered Books for HOD Department with graceful scope */
  const departmentBooks = useMemo(() => {
    return books.filter((b) => {
      if (catalogScope === 'all') return true;
      if (!hodDept || hodDept === 'All') return true;
      const bDept = b.department || b.category || '';
      return matchesDepartment(bDept, hodDept) || !b.department;
    });
  }, [books, hodDept, catalogScope]);

  /* Combined and Filtered Issue Requests / Reservations */
  const pendingIssueRequests = useMemo(() => {
    const map = new Map();

    // Add from reservations
    reservations.forEach((r) => {
      if (['Pending', 'Approved', 'Reserved'].includes(r.status)) {
        const student = getStudentObj(r.userId);
        const staff = getStaffObj(r.userId);
        const userDept = student?.department || student?.dept || staff?.department || staff?.dept || '';
        const bkDept = r.bookId?.department || r.bookId?.category || '';

        const matchDept =
          !hodDept ||
          hodDept === 'All' ||
          matchesDepartment(userDept, hodDept) ||
          matchesDepartment(bkDept, hodDept);

        if (matchDept) {
          const key = `${r.bookId?._id || r.bookId}_${r.userId}`;
          map.set(key, {
            ...r,
            sourceType: 'reservation'
          });
        }
      }
    });

    // Add from transactions
    transactions.forEach((t) => {
      if (['Pending', 'Approved', 'Reserved'].includes(t.status)) {
        const student = getStudentObj(t.userId);
        const staff = getStaffObj(t.userId);
        const userDept = student?.department || student?.dept || staff?.department || staff?.dept || '';
        const bkDept = t.bookId?.department || t.bookId?.category || '';

        const matchDept =
          !hodDept ||
          hodDept === 'All' ||
          matchesDepartment(userDept, hodDept) ||
          matchesDepartment(bkDept, hodDept);

        if (matchDept) {
          const key = `${t.bookId?._id || t.bookId}_${t.userId}`;
          if (!map.has(key)) {
            map.set(key, {
              ...t,
              sourceType: 'transaction'
            });
          }
        }
      }
    });

    return Array.from(map.values());
  }, [reservations, transactions, students, staffList, hodDept]);

  /* Filtered Return Requests */
  const pendingReturnRequests = useMemo(() => {
    return returnRequests.filter((r) => {
      const student = getStudentObj(r.userId);
      const staff = getStaffObj(r.userId);
      const userDept = student?.department || student?.dept || staff?.department || staff?.dept || '';
      const bkDept = r.bookId?.department || r.bookId?.category || '';

      const matchDept =
        !hodDept ||
        hodDept === 'All' ||
        matchesDepartment(userDept, hodDept) ||
        matchesDepartment(bkDept, hodDept);

      return matchDept;
    });
  }, [returnRequests, students, staffList, hodDept]);

  /* Dynamic KPI Metrics */
  const totalBookCopies = useMemo(() => {
    const list = departmentBooks.length > 0 ? departmentBooks : books;
    return list.reduce((acc, b) => acc + (Number(b.totalCopies) || Number(b.copies) || 1), 0);
  }, [departmentBooks, books]);

  const currentlyIssuedCount = useMemo(() => {
    return transactions.filter((t) => {
      const s = String(t.status || '').toLowerCase();
      if (!['issued', 'overdue', 'return requested', 'return pending', 'active', 'borrowed'].includes(s)) return false;
      const student = getStudentObj(t.userId);
      const staff = getStaffObj(t.userId);
      const userDept = student?.department || student?.dept || staff?.department || staff?.dept || '';
      const bkDept = t.bookId?.department || t.bookId?.category || '';
      return !hodDept || hodDept === 'All' || matchesDepartment(userDept, hodDept) || matchesDepartment(bkDept, hodDept);
    }).length;
  }, [transactions, students, staffList, hodDept]);

  const overdueCount = useMemo(() => {
    return transactions.filter((t) => {
      const s = String(t.status || '').toLowerCase();
      if (s !== 'overdue') return false;
      const student = getStudentObj(t.userId);
      const staff = getStaffObj(t.userId);
      const userDept = student?.department || student?.dept || staff?.department || staff?.dept || '';
      const bkDept = t.bookId?.department || t.bookId?.category || '';
      return !hodDept || hodDept === 'All' || matchesDepartment(userDept, hodDept) || matchesDepartment(bkDept, hodDept);
    }).length;
  }, [transactions, students, staffList, hodDept]);

  const activeReadersCount = useMemo(() => {
    const uniqueBorrowers = new Set(
      transactions
        .filter((t) => {
          const student = getStudentObj(t.userId);
          const staff = getStaffObj(t.userId);
          const userDept = student?.department || student?.dept || staff?.department || staff?.dept || '';
          const bkDept = t.bookId?.department || t.bookId?.category || '';
          return !hodDept || hodDept === 'All' || matchesDepartment(userDept, hodDept) || matchesDepartment(bkDept, hodDept);
        })
        .map((t) => t.userId)
    );
    return uniqueBorrowers.size;
  }, [transactions, students, staffList, hodDept]);

  /* Dynamic Top Books */
  const topBooks = useMemo(() => {
    const counts = {};
    transactions.forEach((t) => {
      const title = t.bookId?.title || 'Unknown Title';
      const author = t.bookId?.author || 'Department Catalog';
      if (!counts[title]) {
        counts[title] = { title, author, count: 0 };
      }
      counts[title].count += 1;
    });

    const sorted = Object.values(counts).sort((a, b) => b.count - a.count);
    if (sorted.length > 0) return sorted.slice(0, 3);

    const fallbackList = departmentBooks.length > 0 ? departmentBooks : books;
    return fallbackList.slice(0, 3).map((b) => ({
      title: b.title,
      author: b.author,
      count: 0
    }));
  }, [transactions, departmentBooks, books]);

  /* Dynamic 6-Month Trend */
  const monthlyTrend = useMemo(() => {
    if (transactions.length === 0) return DEFAULT_TREND;

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const currentMonth = new Date().getMonth();
    const last6 = [];

    for (let i = 5; i >= 0; i--) {
      const mIdx = (currentMonth - i + 12) % 12;
      last6.push({
        month: monthNames[mIdx],
        monthIdx: mIdx,
        borrows: 0
      });
    }

    transactions.forEach((tx) => {
      if (tx.issueDate || tx.createdAt) {
        const d = new Date(tx.issueDate || tx.createdAt);
        const m = d.getMonth();
        const found = last6.find((item) => item.monthIdx === m);
        if (found) found.borrows += 1;
      }
    });

    return last6;
  }, [transactions]);

  /* Filtered Catalog Books */
  const categoriesList = useMemo(() => {
    const cats = new Set(['All']);
    const list = departmentBooks.length > 0 ? departmentBooks : books;
    list.forEach((b) => {
      if (b.category) cats.add(b.category);
    });
    return Array.from(cats);
  }, [departmentBooks, books]);

  const displayBooksList = departmentBooks.length > 0 || catalogScope === 'department' ? departmentBooks : books;

  const filteredBooks = useMemo(() => {
    return displayBooksList.filter((b) => {
      const q = search.toLowerCase();
      const matchSearch =
        !search ||
        b.title?.toLowerCase().includes(q) ||
        b.author?.toLowerCase().includes(q) ||
        b.category?.toLowerCase().includes(q) ||
        b.bookId?.toLowerCase().includes(q) ||
        b.isbn?.toLowerCase().includes(q);

      const matchCat =
        selectedCategory === 'All' || b.category === selectedCategory;

      return matchSearch && matchCat;
    });
  }, [displayBooksList, search, selectedCategory]);

  /* Filtered Student Circulation (Dedicated Tab) */
  const filteredStudentCirculation = useMemo(() => {
    const activeStatuses = [
      'issued', 'overdue', 'returned', 'return requested', 
      'return pending', 'active', 'borrowed', 'approved', 'completed'
    ];

    return transactions
      .filter((t) => {
        // Exclude staff transactions
        const isStaff = t.userType === 'Staff' || Boolean(getStaffObj(t.userId));
        return !isStaff;
      })
      .filter((t) => {
        const s = String(t.status || '').trim().toLowerCase();
        return activeStatuses.includes(s) || s.includes('issue') || s.includes('return') || s.includes('overdue');
      })
      .filter((t) => {
        if (circulationScope === 'all' || !hodDept || hodDept === 'All') return true;

        const student = getStudentObj(t.userId);
        const stdDept = student?.department || student?.dept || '';
        const bkDept = t.bookId?.department || t.bookId?.category || '';

        return matchesDepartment(stdDept, hodDept) || matchesDepartment(bkDept, hodDept);
      })
      .filter((t) => {
        const student = getStudentObj(t.userId);
        const name = (student?.name || student?.fullName || String(t.userId || '')).toLowerCase();
        const title = (t.bookId?.title || '').toLowerCase();
        const q = circulationSearch.toLowerCase();

        const matchSearch =
          !circulationSearch ||
          name.includes(q) ||
          title.includes(q) ||
          String(t.userId || '').toLowerCase().includes(q) ||
          String(t.bookCopyId?.barcode || '').toLowerCase().includes(q) ||
          String(t.bookCopyId?.accessionNumber || '').toLowerCase().includes(q);

        const tStatus = String(t.status || '').toLowerCase();
        let matchStatus = true;
        if (circulationStatus === 'Active') {
          matchStatus = ['issued', 'active', 'borrowed'].includes(tStatus);
        } else if (circulationStatus === 'Returned') {
          matchStatus = tStatus === 'returned' || Boolean(t.returnDate);
        } else if (circulationStatus === 'Overdue') {
          matchStatus = tStatus === 'overdue';
        } else if (circulationStatus === 'Return Requested') {
          matchStatus = tStatus.includes('return') && !tStatus.includes('returned');
        }

        return matchSearch && matchStatus;
      });
  }, [transactions, students, staffList, hodDept, circulationSearch, circulationStatus, circulationScope]);

  /* Filtered Faculty / Staff Circulation (Dedicated Tab) */
  const filteredStaffCirculation = useMemo(() => {
    const activeStatuses = [
      'issued', 'overdue', 'returned', 'return requested', 
      'return pending', 'active', 'borrowed', 'approved', 'completed'
    ];

    return transactions
      .filter((t) => {
        // Include only staff transactions
        const isStaff = t.userType === 'Staff' || Boolean(getStaffObj(t.userId));
        return isStaff;
      })
      .filter((t) => {
        const s = String(t.status || '').trim().toLowerCase();
        return activeStatuses.includes(s) || s.includes('issue') || s.includes('return') || s.includes('overdue');
      })
      .filter((t) => {
        if (staffCirculationScope === 'all' || !hodDept || hodDept === 'All') return true;

        const staff = getStaffObj(t.userId);
        const staffDept = staff?.department || staff?.dept || '';
        const bkDept = t.bookId?.department || t.bookId?.category || '';

        return matchesDepartment(staffDept, hodDept) || matchesDepartment(bkDept, hodDept);
      })
      .filter((t) => {
        const staff = getStaffObj(t.userId);
        const name = (staff?.name || String(t.userId || '')).toLowerCase();
        const title = (t.bookId?.title || '').toLowerCase();
        const q = staffCirculationSearch.toLowerCase();

        const matchSearch =
          !staffCirculationSearch ||
          name.includes(q) ||
          title.includes(q) ||
          String(t.userId || '').toLowerCase().includes(q) ||
          String(t.bookCopyId?.barcode || '').toLowerCase().includes(q) ||
          String(t.bookCopyId?.accessionNumber || '').toLowerCase().includes(q);

        const tStatus = String(t.status || '').toLowerCase();
        let matchStatus = true;
        if (staffCirculationStatus === 'Active') {
          matchStatus = ['issued', 'active', 'borrowed'].includes(tStatus);
        } else if (staffCirculationStatus === 'Returned') {
          matchStatus = tStatus === 'returned' || Boolean(t.returnDate);
        } else if (staffCirculationStatus === 'Overdue') {
          matchStatus = tStatus === 'overdue';
        } else if (staffCirculationStatus === 'Return Requested') {
          matchStatus = tStatus.includes('return') && !tStatus.includes('returned');
        }

        return matchSearch && matchStatus;
      });
  }, [transactions, staffList, hodDept, staffCirculationSearch, staffCirculationStatus, staffCirculationScope]);

  /* Department Students Library Roster */
  const departmentStudentsRoster = useMemo(() => {
    return students
      .filter((s) => {
        if (!hodDept || hodDept === 'All') return true;
        const sDept = s.department || s.dept || '';
        return matchesDepartment(sDept, hodDept);
      })
      .map((s) => {
        const sId = String(s.id || s.studentId || s.referenceId || s.rollNo || s._id || '');
        const sRoll = String(s.rollNo || s.referenceId || s.studentId || '');

        const studentTx = transactions.filter((t) => {
          const tid = String(t.userId || '');
          return tid && (tid === sId || tid === sRoll || tid === String(s._id));
        });

        const activeHeld = studentTx.filter((t) => t.status === 'Issued');
        const overdueHeld = studentTx.filter((t) => t.status === 'Overdue');
        const pendingReqs = reservations.filter((r) => {
          const rid = String(r.userId || '');
          return rid && (rid === sId || rid === sRoll || rid === String(r._id)) && ['Pending', 'Reserved'].includes(r.status);
        });

        const totalFine = studentTx.reduce((sum, t) => {
          const fine = Number(t.fineAmount || 0);
          const paid = Number(t.finePaid || 0);
          return sum + Math.max(0, fine - paid);
        }, 0);

        const clearance = clearances.find((c) => {
          const cid = String(c.studentId || c.userId || '');
          return cid && (cid === sId || cid === sRoll || cid === String(s._id));
        });

        return {
          ...s,
          rollNo: s.rollNo || s.studentId || s.referenceId || s.id || 'N/A',
          name: s.name || s.fullName || 'Student',
          sem: s.sem || s.semester || 'Sem 1',
          activeHeldCount: activeHeld.length,
          overdueCount: overdueHeld.length,
          pendingReqCount: pendingReqs.length,
          totalFine,
          clearanceStatus: clearance?.status || (activeHeld.length === 0 && overdueHeld.length === 0 && totalFine === 0 ? 'Eligible' : 'Dues Pending')
        };
      })
      .filter((s) => {
        if (!studentSearch) return true;
        const q = studentSearch.toLowerCase();
        return (
          s.name.toLowerCase().includes(q) ||
          s.rollNo.toLowerCase().includes(q) ||
          String(s.sem).toLowerCase().includes(q)
        );
      });
  }, [students, hodDept, transactions, reservations, clearances, studentSearch]);

  return (
    <div className="hod-library-container">
      {/* HEADER */}
      <div className="hod-library-header">
        <div className="hod-library-title">
          <h1>
            <Library className="text-indigo-600" size={28} />
            Department Library Operations
          </h1>
          <p>
            Monitor department catalog inventory, student & faculty circulation, return timelines, and process loan requests.
          </p>
        </div>

        <div className="hod-header-actions">
          <button
            onClick={fetchLibraryData}
            className="btn-hod-refresh"
            title="Refresh Live Data"
          >
            <RefreshCw
              size={15}
              className={loading ? 'animate-spin' : ''}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* FEEDBACK BANNER */}
      {feedbackMsg && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between text-sm font-semibold ${
            feedbackMsg.type === 'success'
              ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20'
              : 'bg-red-500/10 text-red-600 border border-red-500/20'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedbackMsg.type === 'success' ? (
              <CheckCircle2 size={18} />
            ) : (
              <AlertTriangle size={18} />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
          <button
            onClick={() => setFeedbackMsg(null)}
            className="text-xs underline font-bold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI METRIC CARDS */}
      <div className="hod-library-kpi-grid">
        <div className="hod-kpi-box">
          <div className="hod-kpi-info">
            <span className="hod-kpi-label">Total Books</span>
            <span className="hod-kpi-value">{totalBookCopies}</span>
            <span className="hod-kpi-sub">{books.length} Unique Titles</span>
          </div>
          <div className="hod-kpi-icon indigo">
            <Book size={22} />
          </div>
        </div>

        <div className="hod-kpi-box">
          <div className="hod-kpi-info">
            <span className="hod-kpi-label">Currently Issued</span>
            <span className="hod-kpi-value">{currentlyIssuedCount}</span>
            <span className="hod-kpi-sub">Students & faculty loans</span>
          </div>
          <div className="hod-kpi-icon teal">
            <BookOpen size={22} />
          </div>
        </div>

        <div
          className={`hod-kpi-box ${
            overdueCount > 0 ? 'warning-card' : ''
          }`}
        >
          <div className="hod-kpi-info">
            <span className="hod-kpi-label">Overdue Returns</span>
            <span
              className="hod-kpi-value"
              style={{ color: overdueCount > 0 ? '#d97706' : 'inherit' }}
            >
              {overdueCount}
            </span>
            <span className="hod-kpi-sub">
              {overdueCount > 0 ? 'Requires follow-up' : 'All returns on time'}
            </span>
          </div>
          <div className="hod-kpi-icon amber">
            <Clock size={22} />
          </div>
        </div>

        <div className="hod-kpi-box">
          <div className="hod-kpi-info">
            <span className="hod-kpi-label">Active Readers</span>
            <span className="hod-kpi-value">{activeReadersCount}</span>
            <span className="hod-kpi-sub">Unique department borrowers</span>
          </div>
          <div className="hod-kpi-icon indigo">
            <Users size={22} />
          </div>
        </div>
      </div>

      {/* ANALYTICS & TOP BOOKS */}
      <div className="hod-analytics-grid">
        <div className="hod-chart-panel">
          <div className="panel-header">
            <h3 className="panel-title">
              <TrendingUp size={18} className="text-indigo-600" />
              Borrowing Trend (6 Months)
            </h3>
            <span className="text-xs font-semibold text-muted">
              Live Transactions
            </span>
          </div>

          <div style={{ width: '100%', height: 230 }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrend}>
                <defs>
                  <linearGradient id="colorBorrows" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#163B75" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#163B75" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--border-color)"
                />
                <XAxis
                  dataKey="month"
                  stroke="var(--text-muted)"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="var(--text-muted)"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--bg-main)',
                    borderColor: 'var(--border-color)',
                    borderRadius: '8px',
                    fontSize: '12px'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="borrows"
                  stroke="#163B75"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorBorrows)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="hod-chart-panel">
          <div className="panel-header">
            <h3 className="panel-title">
              <Bookmark size={18} className="text-indigo-600" />
              Top Books Issued
            </h3>
            <span className="text-xs font-semibold text-muted">Popular</span>
          </div>

          <div className="top-books-list">
            {topBooks.map((b, idx) => (
              <div key={idx} className="top-book-item">
                <div className="top-book-meta">
                  <h4>{b.title}</h4>
                  <p>{b.author}</p>
                </div>
                <span className="top-book-pill">
                  {b.count} {b.count === 1 ? 'Borrow' : 'Borrows'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SEPARATED TABS BAR */}
      <div className="hod-tabs-bar">
        {[
          { key: 'Department Catalog', label: 'Department Catalog', count: displayBooksList.length, icon: <Book size={15} /> },
          { key: 'My Borrowed Books', label: 'My Borrowed Books', count: myTransactions.length, icon: <Bookmark size={15} /> },
          { key: 'Student Circulation', label: 'Student Circulation', count: filteredStudentCirculation.length, icon: <GraduationCap size={15} /> },
          { key: 'Faculty Circulation', label: 'Faculty / Staff Circulation', count: filteredStaffCirculation.length, icon: <Briefcase size={15} /> },
          { key: 'Reservations', label: 'Issue Requests', count: pendingIssueRequests.length, alert: pendingIssueRequests.length > 0, icon: <Clock size={15} /> },
          { key: 'Return Requests', label: 'Return Requests', count: pendingReturnRequests.length, alertAmber: pendingReturnRequests.length > 0, icon: <RotateCcw size={15} /> },
          { key: 'Department Students', label: 'Department Students Roster', count: departmentStudentsRoster.length, icon: <Users size={15} /> }
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`hod-tab-item ${
              activeTab === tab.key ? 'active' : ''
            }`}
          >
            <span className="flex items-center gap-1.5">
              {tab.icon}
              {tab.label}
            </span>
            <span
              className={`badge-counter ${
                tab.alert
                  ? 'alert-red'
                  : tab.alertAmber
                    ? 'alert-amber'
                    : ''
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* TAB CONTENT */}
      <div className="space-y-4">
        {/* TAB 1: CATALOG */}
        {activeTab === 'Department Catalog' && (
          <div className="animate-fade-in flex flex-col gap-4">
            <div className="hod-table-toolbar">
              <div className="hod-search-box">
                <Search size={18} className="text-muted" />
                <input
                  type="text"
                  placeholder="Search by title, author, category, ID..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                {/* Scope Switcher */}
                <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setCatalogScope('department')}
                    style={catalogScope === 'department' ? { backgroundColor: '#0B2348', color: '#ffffff' } : undefined}
                    className={`px-3 py-1.5 rounded-md transition-all ${catalogScope === 'department' ? 'bg-indigo-600 text-white shadow-sm font-bold' : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600'}`}
                  >
                    Department Books ({departmentBooks.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setCatalogScope('all')}
                    style={catalogScope === 'all' ? { backgroundColor: '#0B2348', color: '#ffffff' } : undefined}
                    className={`px-3 py-1.5 rounded-md transition-all ${catalogScope === 'all' ? 'bg-indigo-600 text-white shadow-sm font-bold' : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600'}`}
                  >
                    All College Catalog ({books.length})
                  </button>
                </div>

                <select
                  className="hod-select-filter"
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                >
                  {categoriesList.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="hod-table-card">
              <div className="overflow-x-auto">
                <table className="hod-erp-table">
                  <thead>
                    <tr>
                      <th>Book Information</th>
                      <th>Author</th>
                      <th>Category</th>
                      <th>Department</th>
                      <th>Location</th>
                      <th>Copies in Stock</th>
                      <th>Availability</th>
                      <th style={{ textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan="8" className="p-8 text-center text-muted">
                          Loading library catalog...
                        </td>
                      </tr>
                    ) : filteredBooks.length === 0 ? (
                      <tr>
                        <td colSpan="8" className="p-8 text-center text-muted">
                          <BookOpen size={28} className="mx-auto text-slate-400 mb-2" />
                          <p className="font-semibold text-slate-700">No books found matching search criteria.</p>
                          {catalogScope === 'department' && (
                            <button
                              type="button"
                              onClick={() => setCatalogScope('all')}
                              className="mt-2 text-xs font-bold text-indigo-600 underline"
                            >
                              Switch to All College Catalog
                            </button>
                          )}
                        </td>
                      </tr>
                    ) : (
                      filteredBooks.map((book) => {
                        const total = Number(book.totalCopies) || Number(book.copies) || 1;
                        const avail =
                          book.availableCopies !== undefined
                            ? Number(book.availableCopies)
                            : (book.available !== undefined ? Number(book.available) : total);
                        const isAvail = avail > 0;
                        const isRequested = isBookRequestedByHod(book._id || book.id);

                        return (
                          <tr key={book._id}>
                            <td style={{ minWidth: '220px' }}>
                              <div className="flex items-center gap-2.5">
                                <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600">
                                  <BookOpen size={16} />
                                </div>
                                <div>
                                  <span className="font-bold text-[var(--text-main)] block">
                                    {book.title}
                                  </span>
                                  {book.bookId && (
                                    <span className="text-[11px] font-mono text-muted">
                                      ID: {book.bookId}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>

                            <td className="text-muted">{book.author || '-'}</td>

                            <td>
                              <span className="px-2.5 py-1 bg-gray-100 dark:bg-gray-800 rounded-md text-xs font-semibold text-muted">
                                {book.category || 'General'}
                              </span>
                            </td>

                            <td>
                              <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 rounded text-xs font-medium">
                                {book.department || 'All Departments'}
                              </span>
                            </td>

                            <td>
                              <span className="text-xs text-muted">
                                Rack {book.rackNumber || '-'} · Shelf {book.shelfNumber || '-'}
                              </span>
                            </td>

                            <td className="font-bold">
                              {avail} / {total}
                            </td>

                            <td>
                              <span
                                className={`px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 ${
                                  isAvail
                                    ? 'bg-emerald-500/10 text-emerald-600'
                                    : 'bg-red-500/10 text-red-600'
                                  }`}
                              >
                                {isAvail ? 'Available' : 'Out of Stock'}
                              </span>
                            </td>

                            <td style={{ textAlign: 'right' }}>
                              {isRequested ? (
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400 inline-flex items-center gap-1">
                                  <Clock size={12} /> Requested ⏳
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleRequestBook(book)}
                                  disabled={!isAvail || requestingBookId === (book._id || book.id)}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    padding: '7px 14px',
                                    borderRadius: '8px',
                                    border: 'none',
                                    background: isAvail ? '#0B2348' : '#cbd5e1',
                                    color: '#ffffff',
                                    fontWeight: 700,
                                    fontSize: '0.78rem',
                                    cursor: isAvail ? 'pointer' : 'not-allowed',
                                    boxShadow: isAvail ? '0 2px 6px rgba(11, 35, 72,0.25)' : 'none'
                                  }}
                                >
                                  <BookOpen size={13} />
                                  {requestingBookId === (book._id || book.id) ? 'Requesting...' : 'Request Book'}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB: MY BORROWED BOOKS (HOD PERSONAL BORROWING ROSTER) */}
        {activeTab === 'My Borrowed Books' && (
          <div className="animate-fade-in flex flex-col gap-4">
            {/* KPI STAT CARDS */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '14px' }}>
              <div style={{ padding: '16px 20px', borderRadius: '14px', background: '#ffffff', border: '1px solid #e2e8f0', borderLeft: '4px solid #0B2348', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Total Transactions</div>
                <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#0f172a', margin: '4px 0 2px' }}>{myTransactions.length} Volumes</div>
                <div style={{ fontSize: '0.75rem', color: '#64748b' }}>All personal loan records</div>
              </div>

              <div style={{ padding: '16px 20px', borderRadius: '14px', background: '#ffffff', border: '1px solid #e2e8f0', borderLeft: '4px solid #10b981', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#16a34a', textTransform: 'uppercase' }}>Active Issued Loans</div>
                <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#15803d', margin: '4px 0 2px' }}>
                  {myTransactions.filter(t => t.status === 'Issued').length} Books
                </div>
                <div style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: 600 }}>Currently in your possession</div>
              </div>

              <div style={{ padding: '16px 20px', borderRadius: '14px', background: '#ffffff', border: '1px solid #e2e8f0', borderLeft: '4px solid #f59e0b', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#b45309', textTransform: 'uppercase' }}>Pending With Librarian</div>
                <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#b45309', margin: '4px 0 2px' }}>
                  {myTransactions.filter(t => t.status === 'Pending' || isMyReturnPending(t._id)).length} Requests
                </div>
                <div style={{ fontSize: '0.75rem', color: '#b45309', fontWeight: 600 }}>Requests & returns in verification</div>
              </div>

              <div style={{ padding: '16px 20px', borderRadius: '14px', background: '#ffffff', border: '1px solid #e2e8f0', borderLeft: '4px solid #8b5cf6', boxShadow: '0 2px 6px rgba(0,0,0,0.02)' }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#7c3aed', textTransform: 'uppercase' }}>Completed Returns</div>
                <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#6d28d9', margin: '4px 0 2px' }}>
                  {myTransactions.filter(t => t.status === 'Returned' || Boolean(t.returnDate)).length} Books
                </div>
                <div style={{ fontSize: '0.75rem', color: '#7c3aed', fontWeight: 600 }}>Checked in and restocked</div>
              </div>
            </div>

            {/* TOOLBAR */}
            <div className="hod-table-toolbar">
              <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', flexWrap: 'nowrap' }}>
                {['All', 'Active', 'Returned', 'Pending'].map(f => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setMyBorrowStatus(f)}
                    style={{
                      padding: '6px 14px',
                      borderRadius: '20px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: myBorrowStatus === f ? '1px solid #0B2348' : '1px solid #e2e8f0',
                      background: myBorrowStatus === f ? '#0B2348' : '#ffffff',
                      color: myBorrowStatus === f ? '#ffffff' : '#475569'
                    }}
                  >
                    {f === 'All' ? `All My Records (${myTransactions.length})` : f === 'Active' ? 'Active Loans' : f === 'Returned' ? 'Returned' : 'Pending Requests'}
                  </button>
                ))}
              </div>

              <div className="hod-search-box">
                <Search size={18} className="text-muted" />
                <input
                  type="text"
                  placeholder="Search my requested or borrowed books..."
                  value={myBorrowSearch}
                  onChange={(e) => setMyBorrowSearch(e.target.value)}
                />
                {myBorrowSearch && (
                  <button type="button" onClick={() => setMyBorrowSearch('')} className="btn-clear-search">
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* MY BORROWED BOOKS TABLE */}
            <div className="hod-table-card">
              <div className="overflow-x-auto">
                <table className="hod-erp-table">
                  <thead>
                    <tr>
                      <th>Book Information</th>
                      <th>Borrower Account</th>
                      <th>Issue / Request Date</th>
                      <th>Due Date</th>
                      <th>Status & Circulation Stage</th>
                      <th>Fine</th>
                      <th style={{ textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan="7" className="p-8 text-center text-muted">
                          Loading your library records...
                        </td>
                      </tr>
                    ) : filteredMyTransactions.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="p-8 text-center text-muted">
                          <Bookmark size={28} className="mx-auto text-slate-400 mb-2" />
                          <p className="font-semibold text-slate-700">No library transactions found for your HOD account.</p>
                          <p className="text-xs text-muted mt-1">
                            Browse the Department Catalog tab and click <strong>Request Book</strong> to request reference volumes.
                          </p>
                        </td>
                      </tr>
                    ) : (
                      filteredMyTransactions.map((tx) => {
                        const isReturned = tx.status === 'Returned' || Boolean(tx.returnDate);
                        const isIssued = tx.status === 'Issued';
                        const isOverdue = tx.status === 'Overdue';
                        const isPending = tx.status === 'Pending';
                        const isApproved = tx.status === 'Approved';
                        const returnPending = isMyReturnPending(tx._id);
                        const fine = Number(tx.fineAmount || 0);

                        const issueDateFormatted = tx.issueDate ? new Date(tx.issueDate).toLocaleDateString('en-GB') : (tx.requestDate ? new Date(tx.requestDate).toLocaleDateString('en-GB') : '-');
                        const dueDateFormatted = tx.dueDate ? new Date(tx.dueDate).toLocaleDateString('en-GB') : '-';
                        const returnDateFormatted = tx.returnDate ? new Date(tx.returnDate).toLocaleDateString('en-GB') : null;
                        const copyCode = tx.bookCopyId?.accessionNumber || tx.bookCopyId?.barcode || '-';

                        return (
                          <tr key={tx._id}>
                            <td style={{ minWidth: '220px' }}>
                              <div className="flex items-center gap-2.5">
                                <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600">
                                  <BookOpen size={16} />
                                </div>
                                <div>
                                  <span className="font-bold text-[var(--text-main)] block">
                                    {tx.bookId?.title || 'Library Book'}
                                  </span>
                                  <span className="text-[11px] text-muted">
                                    {tx.bookId?.author ? `By ${tx.bookId.author}` : ''} • Copy: <span className="font-mono font-semibold">{copyCode}</span>
                                  </span>
                                </div>
                              </div>
                            </td>

                            <td>
                              <div className="flex flex-col">
                                <span className="font-bold text-xs text-slate-800 dark:text-white flex items-center gap-1.5">
                                  {hodSession.name || 'HOD Member'}
                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded border bg-purple-100 text-purple-700 border-purple-200">
                                    HOD
                                  </span>
                                </span>
                                <span className="text-[11px] text-muted font-mono">{hodDept}</span>
                              </div>
                            </td>

                            <td className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                              {issueDateFormatted}
                            </td>

                            <td className="text-xs">
                              <span className={isOverdue ? 'text-rose-600 font-bold' : 'text-slate-700 dark:text-slate-300 font-medium'}>
                                {dueDateFormatted}
                              </span>
                            </td>

                            <td>
                              {isReturned ? (
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400 inline-flex items-center gap-1 border border-emerald-200">
                                  <CheckCircle2 size={12} /> Returned on {returnDateFormatted || issueDateFormatted}
                                </span>
                              ) : returnPending ? (
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-400 inline-flex items-center gap-1 border border-amber-200">
                                  <RotateCcw size={12} /> Return In Verification
                                </span>
                              ) : isOverdue ? (
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-400 inline-flex items-center gap-1 border border-rose-200">
                                  <AlertCircle size={12} /> Overdue
                                </span>
                              ) : isIssued ? (
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-400 inline-flex items-center gap-1 border border-blue-200">
                                  <Clock size={12} /> Active Loan
                                </span>
                              ) : isApproved ? (
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400 inline-flex items-center gap-1 border border-emerald-200">
                                  <Check size={12} /> Approved (Ready at Desk)
                                </span>
                              ) : (
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 inline-flex items-center gap-1 border border-slate-200">
                                  <Clock size={12} /> Pending Librarian Approval
                                </span>
                              )}
                            </td>

                            <td className="text-xs font-bold text-slate-700 dark:text-slate-300">
                              {fine > 0 ? <span className="text-rose-600">₹{fine}</span> : '₹0'}
                            </td>

                            <td style={{ textAlign: 'right' }}>
                              {(isIssued || isOverdue) && !returnPending ? (
                                <button
                                  type="button"
                                  onClick={() => handleReturnMyBook(tx)}
                                  disabled={returningTxId === tx._id}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    padding: '6px 12px',
                                    borderRadius: '8px',
                                    border: '1px solid #fde68a',
                                    background: '#fffbeb',
                                    color: '#b45309',
                                    fontWeight: 700,
                                    fontSize: '0.76rem',
                                    cursor: returningTxId === tx._id ? 'not-allowed' : 'pointer'
                                  }}
                                >
                                  <RotateCcw size={12} />
                                  {returningTxId === tx._id ? 'Submitting...' : 'Request Return'}
                                </button>
                              ) : returnPending ? (
                                <span className="text-xs font-semibold text-amber-600">
                                  Verification In Progress
                                </span>
                              ) : isPending ? (
                                <span className="text-xs font-semibold text-slate-500">
                                  Awaiting Issue
                                </span>
                              ) : (
                                <span className="text-xs font-semibold text-emerald-600">
                                  Completed ✓
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: STUDENT CIRCULATION (SEPARATE STUDENT SECTION) */}
        {activeTab === 'Student Circulation' && (
          <div className="animate-fade-in flex flex-col gap-4">
            <div className="hod-table-toolbar">
              <div className="hod-search-box">
                <Search size={18} className="text-muted" />
                <input
                  type="text"
                  placeholder="Search by student name, roll number, book title, barcode..."
                  value={circulationSearch}
                  onChange={(e) => setCirculationSearch(e.target.value)}
                />
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                {/* Circulation Scope Switcher */}
                <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setCirculationScope('department')}
                    className={`px-3 py-1.5 rounded-md transition-all ${circulationScope === 'department' ? 'bg-indigo-600 text-white shadow-sm font-bold' : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600'}`}
                  >
                    Department Students
                  </button>
                  <button
                    type="button"
                    onClick={() => setCirculationScope('all')}
                    className={`px-3 py-1.5 rounded-md transition-all ${circulationScope === 'all' ? 'bg-indigo-600 text-white shadow-sm font-bold' : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600'}`}
                  >
                    All College Students ({transactions.filter(t => t.userType !== 'Staff').length})
                  </button>
                </div>

                <select
                  className="hod-select-filter"
                  value={circulationStatus}
                  onChange={(e) => setCirculationStatus(e.target.value)}
                >
                  <option value="All">All Statuses</option>
                  <option value="Active">Not Returned (Active Loans)</option>
                  <option value="Returned">Returned Books</option>
                  <option value="Overdue">Overdue</option>
                  <option value="Return Requested">Return Requested</option>
                </select>
              </div>
            </div>

            <div className="hod-table-card">
              <div className="overflow-x-auto">
                <table className="hod-erp-table">
                  <thead>
                    <tr>
                      <th>Borrower Student</th>
                      <th>Book Title & Details</th>
                      <th>Physical Copy</th>
                      <th>Issue Date</th>
                      <th>Due Date</th>
                      <th>Return Status & Date</th>
                      <th>Fine Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStudentCirculation.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="p-8 text-center text-muted">
                          <GraduationCap size={28} className="mx-auto text-slate-400 mb-2" />
                          <p className="font-semibold text-slate-700">No student circulation records found matching the filter.</p>
                          {circulationScope === 'department' && (
                            <button
                              type="button"
                              onClick={() => setCirculationScope('all')}
                              className="mt-2 text-xs font-bold text-indigo-600 underline"
                            >
                              Switch to All College Students
                            </button>
                          )}
                        </td>
                      </tr>
                    ) : (
                      filteredStudentCirculation.map((issue) => {
                        const borrower = getStudentDisplay(issue.userId);
                        const isReturned = issue.status === 'Returned' || Boolean(issue.returnDate);
                        const isOverdue = issue.status === 'Overdue';
                        const isIssued = issue.status === 'Issued';
                        const isReturnRequested = issue.status === 'Return Requested' || issue.status === 'Return Pending';
                        const isApproved = issue.status === 'Approved';
                        const fine = Number(issue.fineAmount || 0);

                        const returnDateFormatted = issue.returnDate ? new Date(issue.returnDate).toLocaleDateString('en-GB') : null;
                        const issueDateFormatted = issue.issueDate ? new Date(issue.issueDate).toLocaleDateString('en-GB') : (issue.requestDate ? new Date(issue.requestDate).toLocaleDateString('en-GB') : '-');
                        const dueDateFormatted = issue.dueDate ? new Date(issue.dueDate).toLocaleDateString('en-GB') : '-';

                        return (
                          <tr key={issue._id}>
                            <td>
                              <div className="flex flex-col">
                                <span className="font-bold text-[var(--text-main)]">
                                  {borrower.name}
                                </span>
                                <span className="text-xs text-muted">
                                  {borrower.details}
                                </span>
                              </div>
                            </td>

                            <td style={{ minWidth: '200px' }}>
                              <span className="font-semibold text-[var(--text-main)] block">
                                {issue.bookId?.title || 'Catalog Book'}
                              </span>
                              <span className="text-xs text-muted">
                                {issue.bookId?.author ? `By ${issue.bookId.author}` : ''}
                              </span>
                            </td>

                            <td>
                              <span className="text-xs font-mono text-muted">
                                {issue.bookCopyId?.accessionNumber || issue.bookCopyId?.barcode || '-'}
                              </span>
                            </td>

                            <td className="text-sm text-muted">
                              {issueDateFormatted}
                            </td>

                            <td className="text-sm">
                              <span
                                className={
                                  isOverdue
                                    ? 'text-red-600 font-bold'
                                    : 'text-muted'
                                }
                              >
                                {dueDateFormatted}
                              </span>
                            </td>

                            {/* RETURN STATUS & EXACT RETURN DATE */}
                            <td>
                              {isReturned ? (
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 bg-emerald-500/10 text-emerald-700 border border-emerald-500/20">
                                  <CheckCircle2 size={12} className="text-emerald-600" />
                                  Returned on {returnDateFormatted || issueDateFormatted}
                                </span>
                              ) : isOverdue ? (
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 bg-red-500/10 text-red-600 border border-red-500/20">
                                  <AlertTriangle size={12} />
                                  Not Returned (Overdue)
                                </span>
                              ) : isIssued ? (
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 bg-slate-800/10 text-blue-700 border border-blue-500/20">
                                  <Clock size={12} className="text-blue-600" />
                                  Not Returned (Active Loan)
                                </span>
                              ) : isReturnRequested ? (
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 bg-amber-500/10 text-amber-700 border border-amber-500/20">
                                  <RotateCcw size={12} className="text-amber-600" />
                                  Return In Verification
                                </span>
                              ) : isApproved ? (
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 bg-indigo-500/10 text-indigo-700 border border-indigo-500/20">
                                  Approved (Awaiting Collection)
                                </span>
                              ) : (
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600">
                                  {issue.status || 'Pending'}
                                </span>
                              )}
                            </td>

                            <td>
                              {fine > 0 ? (
                                <span className="text-xs font-bold text-red-600">
                                  ₹{fine}
                                </span>
                              ) : (
                                <span className="text-xs font-semibold text-emerald-600">
                                  ₹0 (No Dues)
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: FACULTY / STAFF CIRCULATION (SEPARATE STAFF SECTION) */}
        {activeTab === 'Faculty Circulation' && (
          <div className="animate-fade-in flex flex-col gap-4">
            <div className="hod-table-toolbar">
              <div className="hod-search-box">
                <Search size={18} className="text-muted" />
                <input
                  type="text"
                  placeholder="Search by faculty name, staff ID, book title, barcode..."
                  value={staffCirculationSearch}
                  onChange={(e) => setStaffCirculationSearch(e.target.value)}
                />
              </div>

              <div className="flex items-center gap-3 flex-wrap">
                {/* Staff Circulation Scope Switcher */}
                <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setStaffCirculationScope('department')}
                    className={`px-3 py-1.5 rounded-md transition-all ${staffCirculationScope === 'department' ? 'bg-indigo-600 text-white shadow-sm font-bold' : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600'}`}
                  >
                    Department Faculty
                  </button>
                  <button
                    type="button"
                    onClick={() => setStaffCirculationScope('all')}
                    className={`px-3 py-1.5 rounded-md transition-all ${staffCirculationScope === 'all' ? 'bg-indigo-600 text-white shadow-sm font-bold' : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600'}`}
                  >
                    All College Faculty ({transactions.filter(t => t.userType === 'Staff' || Boolean(getStaffObj(t.userId))).length})
                  </button>
                </div>

                <select
                  className="hod-select-filter"
                  value={staffCirculationStatus}
                  onChange={(e) => setStaffCirculationStatus(e.target.value)}
                >
                  <option value="All">All Statuses</option>
                  <option value="Active">Not Returned (Active Loans)</option>
                  <option value="Returned">Returned Books</option>
                  <option value="Overdue">Overdue</option>
                  <option value="Return Requested">Return Requested</option>
                </select>
              </div>
            </div>

            <div className="hod-table-card">
              <div className="overflow-x-auto">
                <table className="hod-erp-table">
                  <thead>
                    <tr>
                      <th>Borrower Faculty / Staff</th>
                      <th>Book Title & Details</th>
                      <th>Physical Copy</th>
                      <th>Issue Date</th>
                      <th>Due Date</th>
                      <th>Return Status & Date</th>
                      <th>Fine Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStaffCirculation.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="p-8 text-center text-muted">
                          <Briefcase size={28} className="mx-auto text-slate-400 mb-2" />
                          <p className="font-semibold text-slate-700">No faculty borrowing records found.</p>
                          <p className="text-xs text-muted mt-1">Books issued to or reserved by department teachers/staff will be tracked here.</p>
                          {staffCirculationScope === 'department' && (
                            <button
                              type="button"
                              onClick={() => setStaffCirculationScope('all')}
                              className="mt-2 text-xs font-bold text-indigo-600 underline"
                            >
                              Switch to All College Faculty
                            </button>
                          )}
                        </td>
                      </tr>
                    ) : (
                      filteredStaffCirculation.map((issue) => {
                        const borrower = getStaffDisplay(issue.userId);
                        const isReturned = issue.status === 'Returned' || Boolean(issue.returnDate);
                        const isOverdue = issue.status === 'Overdue';
                        const isIssued = issue.status === 'Issued';
                        const isReturnRequested = issue.status === 'Return Requested' || issue.status === 'Return Pending';
                        const isApproved = issue.status === 'Approved';
                        const fine = Number(issue.fineAmount || 0);

                        const returnDateFormatted = issue.returnDate ? new Date(issue.returnDate).toLocaleDateString('en-GB') : null;
                        const issueDateFormatted = issue.issueDate ? new Date(issue.issueDate).toLocaleDateString('en-GB') : (issue.requestDate ? new Date(issue.requestDate).toLocaleDateString('en-GB') : '-');
                        const dueDateFormatted = issue.dueDate ? new Date(issue.dueDate).toLocaleDateString('en-GB') : '-';

                        return (
                          <tr key={issue._id}>
                            <td>
                              <div className="flex flex-col">
                                <span className="font-bold text-[var(--text-main)]">
                                  {borrower.name}
                                </span>
                                <span className="text-xs text-muted">
                                  {borrower.details}
                                </span>
                              </div>
                            </td>

                            <td style={{ minWidth: '200px' }}>
                              <span className="font-semibold text-[var(--text-main)] block">
                                {issue.bookId?.title || 'Catalog Book'}
                              </span>
                              <span className="text-xs text-muted">
                                {issue.bookId?.author ? `By ${issue.bookId.author}` : ''}
                              </span>
                            </td>

                            <td>
                              <span className="text-xs font-mono text-muted">
                                {issue.bookCopyId?.accessionNumber || issue.bookCopyId?.barcode || '-'}
                              </span>
                            </td>

                            <td className="text-sm text-muted">
                              {issueDateFormatted}
                            </td>

                            <td className="text-sm">
                              <span
                                className={
                                  isOverdue
                                    ? 'text-red-600 font-bold'
                                    : 'text-muted'
                                }
                              >
                                {dueDateFormatted}
                              </span>
                            </td>

                            {/* RETURN STATUS & EXACT RETURN DATE */}
                            <td>
                              {isReturned ? (
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 bg-emerald-500/10 text-emerald-700 border border-emerald-500/20">
                                  <CheckCircle2 size={12} className="text-emerald-600" />
                                  Returned on {returnDateFormatted || issueDateFormatted}
                                </span>
                              ) : isOverdue ? (
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 bg-red-500/10 text-red-600 border border-red-500/20">
                                  <AlertTriangle size={12} />
                                  Not Returned (Overdue)
                                </span>
                              ) : isIssued ? (
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 bg-slate-800/10 text-blue-700 border border-blue-500/20">
                                  <Clock size={12} className="text-blue-600" />
                                  Not Returned (Active Loan)
                                </span>
                              ) : isReturnRequested ? (
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 bg-amber-500/10 text-amber-700 border border-amber-500/20">
                                  <RotateCcw size={12} className="text-amber-600" />
                                  Return In Verification
                                </span>
                              ) : isApproved ? (
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1 bg-indigo-500/10 text-indigo-700 border border-indigo-500/20">
                                  Approved (Awaiting Collection)
                                </span>
                              ) : (
                                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600">
                                  {issue.status || 'Pending'}
                                </span>
                              )}
                            </td>

                            <td>
                              {fine > 0 ? (
                                <span className="text-xs font-bold text-red-600">
                                  ₹{fine}
                                </span>
                              ) : (
                                <span className="text-xs font-semibold text-emerald-600">
                                  ₹0 (No Dues)
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: ISSUE REQUESTS (RESERVATIONS) */}
        {activeTab === 'Reservations' && (
          <div className="animate-fade-in">
            <div className="hod-table-card">
              <div className="overflow-x-auto">
                <table className="hod-erp-table">
                  <thead>
                    <tr>
                      <th>Borrower Info</th>
                      <th>Borrower Role</th>
                      <th>Book Requested</th>
                      <th>Department</th>
                      <th>Request Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingIssueRequests.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="p-10 text-center text-muted">
                          <CheckCircle2 size={32} className="mx-auto text-emerald-500 mb-2" />
                          <p className="font-bold text-[var(--text-main)]">No Pending Issue Requests</p>
                          <p className="text-xs text-muted mt-1">All student and faculty book requests have been processed.</p>
                        </td>
                      </tr>
                    ) : (
                      pendingIssueRequests.map((req) => {
                        const isStaff = req.userType === 'Staff' || Boolean(getStaffObj(req.userId));
                        const borrower = isStaff ? getStaffDisplay(req.userId) : getStudentDisplay(req.userId);
                        const isApproved = req.status === 'Approved';

                        return (
                          <tr key={req._id}>
                            <td>
                              <div className="flex flex-col">
                                <span className="font-bold text-[var(--text-main)]">
                                  {borrower.name}
                                </span>
                                <span className="text-xs text-muted">
                                  {borrower.details}
                                </span>
                              </div>
                            </td>

                            <td>
                              <span className={`px-2 py-0.5 rounded text-xs font-bold ${isStaff ? 'bg-purple-50 text-purple-700 border border-purple-200' : 'bg-blue-50 text-blue-700 border border-blue-200'}`}>
                                {isStaff ? 'Faculty' : 'Student'}
                              </span>
                            </td>

                            <td style={{ minWidth: '220px' }}>
                              <div className="flex items-center gap-2">
                                <BookOpen size={16} className="text-indigo-600" />
                                <span className="font-semibold text-[var(--text-main)]">
                                  {req.bookId?.title || 'Book Title'}
                                </span>
                              </div>
                            </td>

                            <td>
                              <span className="px-2 py-0.5 bg-gray-100 dark:bg-gray-800 rounded text-xs font-semibold text-muted">
                                {req.bookId?.department || req.bookId?.category || 'General'}
                              </span>
                            </td>

                            <td className="text-sm text-muted">
                              {req.requestDate
                                ? new Date(req.requestDate).toLocaleDateString()
                                : '-'}
                            </td>

                            <td>
                              <span
                                className={`px-2 py-0.5 rounded text-xs font-bold ${
                                  isApproved
                                    ? 'bg-emerald-500/10 text-emerald-600'
                                    : 'bg-amber-500/10 text-amber-600'
                                }`}
                              >
                                {req.status || 'Pending'}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: RETURN REQUESTS */}
        {activeTab === 'Return Requests' && (
          <div className="animate-fade-in">
            <div className="hod-table-card">
              <div className="overflow-x-auto">
                <table className="hod-erp-table">
                  <thead>
                    <tr>
                      <th>Borrower</th>
                      <th>Role</th>
                      <th>Book & Allocated Copy</th>
                      <th>Issue / Due Date</th>
                      <th>Fine Amount</th>
                      <th>Request Date</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingReturnRequests.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="p-10 text-center text-muted">
                          <CheckCircle2 size={32} className="mx-auto text-emerald-500 mb-2" />
                          <p className="font-bold text-[var(--text-main)]">No Pending Return Requests</p>
                          <p className="text-xs text-muted mt-1">All physical return requests have been acknowledged.</p>
                        </td>
                      </tr>
                    ) : (
                      pendingReturnRequests.map((request) => {
                        const isStaff = request.userType === 'Staff' || Boolean(getStaffObj(request.userId));
                        const borrower = isStaff ? getStaffDisplay(request.userId) : getStudentDisplay(request.userId);
                        const transaction = request.transactionId || {};
                        const fine = Number(transaction.fineAmount || 0);

                        return (
                          <tr key={request._id}>
                            <td>
                              <div className="flex flex-col">
                                <span className="font-bold text-[var(--text-main)]">
                                  {borrower.name}
                                </span>
                                <span className="text-xs text-muted">
                                  {borrower.details}
                                </span>
                              </div>
                            </td>

                            <td>
                              <span className={`px-2 py-0.5 rounded text-xs font-bold ${isStaff ? 'bg-purple-50 text-purple-700 border border-purple-200' : 'bg-blue-50 text-blue-700 border border-blue-200'}`}>
                                {isStaff ? 'Faculty' : 'Student'}
                              </span>
                            </td>

                            <td style={{ minWidth: '220px' }}>
                              <div className="flex flex-col">
                                <span className="font-semibold text-[var(--text-main)] flex items-center gap-1.5">
                                  <BookOpen size={14} className="text-indigo-600" />
                                  {request.bookId?.title || 'Unknown Book'}
                                </span>
                                <span className="text-xs font-mono text-muted mt-0.5">
                                  Copy: {request.bookCopyId?.accessionNumber || request.bookCopyId?.barcode || '-'}
                                </span>
                              </div>
                            </td>

                            <td>
                              <div className="flex flex-col text-xs text-muted">
                                <span>
                                  Issued: {transaction.issueDate ? new Date(transaction.issueDate).toLocaleDateString() : '-'}
                                </span>
                                <span>
                                  Due: {transaction.dueDate ? new Date(transaction.dueDate).toLocaleDateString() : '-'}
                                </span>
                              </div>
                            </td>

                            <td>
                              <span className={fine > 0 ? 'font-bold text-red-600 text-sm' : 'font-semibold text-emerald-600 text-sm'}>
                                ₹{fine.toFixed(2)}
                              </span>
                            </td>

                            <td className="text-sm text-muted">
                              {request.requestDate
                                ? new Date(request.requestDate).toLocaleDateString()
                                : '-'}
                            </td>

                            <td>
                              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                {request.status || 'Return Requested'}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: DEPARTMENT STUDENTS LIBRARY ROSTER */}
        {activeTab === 'Department Students' && (
          <div className="animate-fade-in flex flex-col gap-4">
            <div className="hod-table-toolbar">
              <div className="hod-search-box">
                <Search size={18} className="text-muted" />
                <input
                  type="text"
                  placeholder="Search students by name, roll number, semester..."
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                />
              </div>

              <div className="flex items-center gap-2 text-xs font-bold text-slate-500 bg-slate-50 dark:bg-slate-800/60 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700">
                <GraduationCap size={16} className="text-indigo-600" />
                <span>Department: {hodDept || 'All'}</span>
                <span className="bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 px-2 py-0.5 rounded-full font-bold ml-1">
                  {departmentStudentsRoster.length} Enrolled
                </span>
              </div>
            </div>

            <div className="hod-table-card">
              <div className="overflow-x-auto">
                <table className="hod-erp-table">
                  <thead>
                    <tr>
                      <th>Student Details</th>
                      <th>Semester</th>
                      <th>Books Held</th>
                      <th>Overdue</th>
                      <th>Pending Requests</th>
                      <th>Total Dues</th>
                      <th>Clearance Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {departmentStudentsRoster.length === 0 ? (
                      <tr>
                        <td colSpan="7" className="p-8 text-center text-muted">
                          <Users size={32} className="mx-auto text-slate-400 mb-2" />
                          <p className="font-bold text-slate-700">No students found for this department.</p>
                          <p className="text-xs text-muted mt-1">Make sure department names match or sync student registrations.</p>
                        </td>
                      </tr>
                    ) : (
                      departmentStudentsRoster.map((student) => (
                        <tr key={student.id || student._id || student.rollNo}>
                          <td>
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 font-bold text-xs flex items-center justify-center">
                                {student.name.substring(0, 2).toUpperCase()}
                              </div>
                              <div className="flex flex-col">
                                <span className="font-bold text-[var(--text-main)]">
                                  {student.name}
                                </span>
                                <span className="text-xs text-muted font-mono">
                                  {student.rollNo}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td>
                            <span className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-xs font-semibold text-slate-600 dark:text-slate-300">
                              {student.sem}
                            </span>
                          </td>

                          <td>
                            <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${student.activeHeldCount > 0 ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'text-slate-500'}`}>
                              {student.activeHeldCount} {student.activeHeldCount === 1 ? 'Book' : 'Books'}
                            </span>
                          </td>

                          <td>
                            {student.overdueCount > 0 ? (
                              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                {student.overdueCount} Overdue
                              </span>
                            ) : (
                              <span className="text-xs font-semibold text-emerald-600">
                                0 Overdue
                              </span>
                            )}
                          </td>

                          <td>
                            {student.pendingReqCount > 0 ? (
                              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                {student.pendingReqCount} Request
                              </span>
                            ) : (
                              <span className="text-xs text-muted">0</span>
                            )}
                          </td>

                          <td>
                            {student.totalFine > 0 ? (
                              <span className="text-xs font-bold text-red-600">
                                ₹{student.totalFine.toFixed(2)}
                              </span>
                            ) : (
                              <span className="text-xs font-semibold text-emerald-600">
                                ₹0.00
                              </span>
                            )}
                          </td>

                          <td>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-bold inline-flex items-center gap-1 ${
                                student.clearanceStatus === 'Approved' || student.clearanceStatus === 'Eligible'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : student.clearanceStatus === 'Pending'
                                  ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                  : 'bg-slate-100 text-slate-700 border border-slate-200'
                              }`}
                            >
                              {student.clearanceStatus === 'Approved' ? (
                                <>
                                  <ShieldCheck size={12} />
                                  <span>Certified</span>
                                </>
                              ) : student.clearanceStatus === 'Eligible' ? (
                                <>
                                  <CheckCircle2 size={12} />
                                  <span>Eligible</span>
                                </>
                              ) : student.clearanceStatus === 'Pending' ? (
                                <>
                                  <Clock size={12} />
                                  <span>In Review</span>
                                </>
                              ) : (
                                <>
                                  <AlertCircle size={12} />
                                  <span>Dues Pending</span>
                                </>
                              )}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HodLibrary;
